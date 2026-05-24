import cv2
import mediapipe as mp
import numpy as np

class PoseEngine:
    def __init__(self):
        # MediaPipe Pose 솔루션 초기화
        self.mp_pose = mp.solutions.pose
        self.pose = self.mp_pose.Pose(
            static_image_mode=False,
            model_complexity=1,
            smooth_landmarks=True,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )

    def calculate_angle(self, a, b, c):
        """
        세 점 (a, b, c)을 받아 b를 정점으로 하는 사잇각(degree)을 계산
        a: 고관절, b: 무릎, c: 발목
        """
        a = np.array(a)  # First
        b = np.array(b)  # Mid
        c = np.array(c)  # End
        
        # 벡터 내적과 라디안 연산을 이용한 각도 산출
        radians = np.arctan2(c[1]-b[1], c[0]-b[0]) - np.arctan2(a[1]-b[1], a[0]-b[0])
        angle = np.abs(radians*180.0/np.pi)
        
        if angle > 180.0:
            angle = 360 - angle
            
        return angle

    def process_frame(self, image_bytes):
        """
        재민이 앱에서 날아온 이미지 바이트를 해석해 무릎 각도와 위험 플래그를 반환
        """
        # 1. 바이너리 이미지를 OpenCV 행렬 데이터로 변환
        nparr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            return {"status": "ERROR", "angle": 0}

        # 2. MediaPipe 연산을 위해 RGB로 전환
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.pose.process(rgb_frame)
        
        # 관절 검출 실패 시 기본값 리턴
        if not results.pose_landmarks:
            return {"status": "NO_HUMAN", "angle": 0}
            
        try:
            landmarks = results.pose_landmarks.landmark
            
            # 왼쪽 다리 기준 랜드마크 추출 (기획서 매핑 기준)
            # 24: 왼쪽 고관절, 26: 왼쪽 무릎, 28: 왼쪽 발목
            hip = [landmarks[self.mp_pose.PoseBoundary.LEFT_HIP.value].x,
                   landmarks[self.mp_pose.PoseBoundary.LEFT_HIP.value].y]
            knee = [landmarks[self.mp_pose.PoseBoundary.LEFT_KNEE.value].x,
                    landmarks[self.mp_pose.PoseBoundary.LEFT_KNEE.value].y]
            ankle = [landmarks[self.mp_pose.PoseBoundary.LEFT_ANKLE.value].x,
                     landmarks[self.mp_pose.PoseBoundary.LEFT_ANKLE.value].y]
            
            # 3. 사잇각 계산 알고리즘 가동
            current_angle = self.calculate_angle(hip, knee, ankle)
            
            # 4. 임계치 검증 (80도 이하로 꺾이면 무릎 무너짐 경고 플래그 생성)
            status = "DANGER" if current_angle < 80 else "NORMAL"
            
            return {
                "status": status,
                "angle": round(current_angle, 2)
            }
            
        except Exception as e:
            return {"status": "ERROR", "angle": 0}