import cv2
import numpy as np

from app.image_processing import analyze_mask_quality


def test_blank_cell_is_detected():
    result=analyze_mask_quality(np.zeros((256,256),np.uint8))
    assert result["status"]=="blank"
    assert result["blank_confidence"]==1.0


def test_clipped_cell_is_detected_and_reports_all_metrics():
    mask=np.zeros((256,256),np.uint8)
    cv2.rectangle(mask,(0,40),(110,210),255,12)
    result=analyze_mask_quality(mask)
    assert result["status"]=="clipped"
    for key in ("ink_pixel_ratio","bounding_box","bounding_box_ratio","center_offset_x","center_offset_y","touches_safe_area","touches_crop_boundary","connected_component_count","largest_component_ratio","estimated_stroke_width","blank_confidence","clipping_risk","noise_score"):
        assert key in result
