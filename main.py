from fastapi import FastAPI, WebSocket
from pose_engine import PoseEngine  # 준영이가 만든 AI 엔진 장착!
import asyncio

app = FastAPI()

# AI 관절 연산 엔진 초기화
engine = PoseEngine()

@app.get("/")
def read_root():
    return {"message": "마이티처 AI 연산 서버가 정상 작동 중입니다!"}

@app.websocket("/ws/coaching")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("📢 프론트엔드 앱이 성공적으로 웹소켓에 연결되었습니다!")
    
    try:
        while True:
            # 1. 앱에서 실시간 카메라 프레임 이미지 바이트를 받음
            image_bytes = await websocket.receive_bytes()
            
            # 2. MediaPipe 엔진으로 관절 각도 계산
            result = engine.process_frame(image_bytes)
            
            # 3. 계산된 결과(정상/위험 상태 및 각도) 가공
            status = result["status"]
            angle = result["angle"]
            
            # 피드백 메시지 생성
            tts_message = "자세가 아주 좋습니다. 그대로 진행하세요!"
            if status == "DANGER":
                tts_message = f"주의! 현재 무릎 각도가 {angle}도 입니다. 무릎이 안으로 무너지지 않게 발바닥 바깥쪽에 힘을 주세요!"
            elif status == "NO_HUMAN":
                tts_message = "카메라 앵글 안에 전신이 나오도록 서 주세요."

            response_json = {
                "status": status,
                "angle": angle,
                "tts_message": tts_message
            }
            
            # 4. 분석 결과를 앱으로 즉시 전송!
            await websocket.send_json(response_json)
            await asyncio.sleep(0.03)
            
    except Exception as e:
        print(f"❌ 연결 종료 또는 에러 발생: {e}")