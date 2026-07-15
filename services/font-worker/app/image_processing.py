import cv2
import numpy as np
from .hangul import HangulDecomposition
def normalize_glyph(image_bytes:bytes,size:int=512)->np.ndarray:
    image=cv2.imdecode(np.frombuffer(image_bytes,np.uint8),cv2.IMREAD_GRAYSCALE)
    if image is None: raise ValueError("INVALID_IMAGE")
    _,mask=cv2.threshold(image,0,255,cv2.THRESH_BINARY_INV+cv2.THRESH_OTSU)
    points=cv2.findNonZero(mask)
    if points is None: raise ValueError("EMPTY_GLYPH")
    x,y,w,h=cv2.boundingRect(points); crop=mask[y:y+h,x:x+w]
    scale=min((size*.75)/max(w,1),(size*.75)/max(h,1)); resized=cv2.resize(crop,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
    result=np.zeros((size,size),dtype=np.uint8); oy=(size-resized.shape[0])//2; ox=(size-resized.shape[1])//2; result[oy:oy+resized.shape[0],ox:ox+resized.shape[1]]=resized
    return result

def split_hangul_regions(mask:np.ndarray,decomposition:HangulDecomposition)->dict[str,np.ndarray]:
    """디버그/전처리용 공간 분리. 종성이 있으면 하단 38%를 절대 본문 crop에서 버리지 않는다."""
    height,width=mask.shape[:2]; jong_top=round(height*.62)
    upper=mask[:jong_top,:]
    midpoint=width//2
    regions={"choseong":upper[:,:midpoint],"jungseong":upper[:,midpoint:]}
    regions["jongseong"]=mask[jong_top:,:] if decomposition.has_jongseong else np.zeros((height-jong_top,width),dtype=mask.dtype)
    return regions

def foreground_ratio(mask:np.ndarray)->float:
    return float(np.count_nonzero(mask))/float(mask.size) if mask.size else 0.0

def analyze_mask_quality(mask:np.ndarray)->dict:
    """측정값만으로 판정하는 보수적인 셀 품질 검사."""
    if mask is None or mask.size==0:
        return {"status":"blank","quality_score":0,"ink_pixel_ratio":0.0,"blank_confidence":1.0}
    binary=(mask>0).astype(np.uint8)*255
    ink=foreground_ratio(binary);height,width=binary.shape[:2];points=cv2.findNonZero(binary)
    if points is None:
        return {"status":"blank","quality_score":0,"ink_pixel_ratio":0.0,"blank_confidence":1.0}
    x,y,w,h=cv2.boundingRect(points);bbox_ratio=(w*h)/float(width*height);center_x=(x+w/2)/width-.5;center_y=(y+h/2)/height-.5
    count,_,stats,_=cv2.connectedComponentsWithStats(binary,8);areas=stats[1:,cv2.CC_STAT_AREA] if count>1 else np.array([],dtype=int);total=max(int(areas.sum()),1);largest=float(areas.max()/total) if areas.size else 0.0
    min_area=max(8,round(binary.size*.00008));noise_area=int(areas[areas<min_area].sum()) if areas.size else 0;noise=noise_area/total
    significant=int(np.count_nonzero(areas>=min_area));distance=cv2.distanceTransform(binary,cv2.DIST_L2,5);stroke_values=distance[distance>0];stroke=float(np.median(stroke_values)*2) if stroke_values.size else 0.0
    safe_margin=max(2,round(min(width,height)*.06));touches_crop=x<=1 or y<=1 or x+w>=width-1 or y+h>=height-1;touches_safe=x<=safe_margin or y<=safe_margin or x+w>=width-safe_margin or y+h>=height-safe_margin
    clipping=min(1.0,(1.0 if touches_crop else .45 if touches_safe else 0.0)+max(0.0,bbox_ratio-.72));blank_conf=max(0.0,min(1.0,1-ink/.012))
    status="valid"
    if ink<.002:status="blank"
    elif bbox_ratio<.015 or ink<.004:status="too_small"
    elif bbox_ratio>.86 or ink>.55:status="too_large"
    elif touches_crop:status="clipped"
    elif noise>.18:status="too_noisy"
    elif significant>18 and largest<.45:status="fragmented"
    elif touches_safe or largest<.35:status="manual_review"
    penalty=blank_conf*55+clipping*25+noise*35+max(0,significant-8)*1.5+abs(center_x)*12+abs(center_y)*12
    return {"status":status,"quality_score":round(max(0,min(100,100-penalty))),"ink_pixel_ratio":ink,"bounding_box":[x,y,w,h],"bounding_box_ratio":bbox_ratio,"center_offset_x":center_x,"center_offset_y":center_y,"touches_safe_area":touches_safe,"touches_crop_boundary":touches_crop,"connected_component_count":significant,"largest_component_ratio":largest,"estimated_stroke_width":stroke,"blank_confidence":blank_conf,"clipping_risk":clipping,"noise_score":noise}

def remove_colored_guides(image:np.ndarray)->np.ndarray:
    """저채도 검은 필기는 유지하고 연한 녹색/회색 가이드만 흰색으로 제거한다."""
    hsv=cv2.cvtColor(image,cv2.COLOR_BGR2HSV);saturation=hsv[:,:,1];value=hsv[:,:,2]
    ink=(value<105)&((saturation<90)|(value<55));result=np.full(image.shape[:2],255,np.uint8);result[ink]=0;return result

def process_cell(image:np.ndarray)->dict[str,np.ndarray|dict]:
    if image is None or image.size==0:raise ValueError("EMPTY_CELL")
    guide_removed=remove_colored_guides(image)
    binary=cv2.adaptiveThreshold(guide_removed,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY_INV,31,9)
    count,labels,stats,_=cv2.connectedComponentsWithStats(binary,8);clean=np.zeros_like(binary)
    for index in range(1,count):
        area=stats[index,cv2.CC_STAT_AREA]
        if area>=max(8,binary.size*.00008):clean[labels==index]=255
    points=cv2.findNonZero(clean)
    if points is None:return {"guide_removed":guide_removed,"binary":binary,"final":clean,"metadata":{"status":"needs_review","issues":["empty"]}}
    x,y,w,h=cv2.boundingRect(points);margin=max(8,round(max(w,h)*.08));x0=max(0,x-margin);y0=max(0,y-margin);x1=min(clean.shape[1],x+w+margin);y1=min(clean.shape[0],y+h+margin);final=clean[y0:y1,x0:x1]
    quality=analyze_mask_quality(clean)
    return {"guide_removed":guide_removed,"binary":binary,"final":final,"metadata":quality}
