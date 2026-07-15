from pydantic import AliasChoices,Field
from pydantic_settings import BaseSettings, SettingsConfigDict
class Settings(BaseSettings):
    supabase_url: str
    supabase_service_role_key: str = Field(
        validation_alias=AliasChoices("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY")
    )
    font_worker_id: str = "font-worker-local"
    font_worker_poll_interval: float = 1.0
    font_worker_temp_dir: str = "/tmp/fontmaru"
    local_font_endpoint: str = Field(default="http://127.0.0.1:8080/v1/generate-font",validation_alias=AliasChoices("LOCAL_FONT_ENDPOINT","AI_MODEL_ENDPOINT"))
    local_base_font_path: str = "C:/Windows/Fonts/NotoSansKR-VF.ttf"
    model_config = SettingsConfigDict(env_file=(".env", ".env.local"), extra="ignore")
