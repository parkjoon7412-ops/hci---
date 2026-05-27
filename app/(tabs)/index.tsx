import * as Speech from 'expo-speech';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

export default function HomeScreen() {
  // 실시간 상태 관리를 위한 State 세팅
  const [uiState, setUiState] = useState<'Normal' | 'Warning'>('Normal');
  const [lineColor, setLineColor] = useState('#00FF00'); // 기본 연녹색
  const [count, setCount] = useState(0);
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);

  // 1. 초기 30초 캘리브레이션(동적 가동 범위 측정) 시뮬레이션
  useEffect(() => {
    if (!isCalibrated) {
      const calibInterval = setInterval(() => {
        setCalibrationProgress((prev) => {
          if (prev >= 100) {
            clearInterval(calibInterval);
            setIsCalibrated(true);
            return 100;
          }
          return prev + 20; // 20%씩 증가
        });
      }, 1000);
      return () => clearInterval(calibInterval);
    }
  }, [isCalibrated]);

  // 2. 실시간 운동 수행 코칭 시뮬레이션 (백엔드 JSON 수신 모킹)
  useEffect(() => {
    if (!isCalibrated) return;

    const mockInterval = setInterval(() => {
      // 4초마다 가상의 백엔드 웹소켓 데이터(JSON)가 수신되는 흐름
      const mockJsonResponse = {
        "event": "workout_feedback",
        "current_count": count + 1,
        "ui_state": count % 2 === 0 ? "Warning" : "Normal",
        "line_color": count % 2 === 0 ? "#FF0000" : "#00FF00",
        "tts_text": "재민 님, 무릎이 안쪽 가이드선 밖으로 모이고 있어요! 발바닥 바깥쪽에 힘을 주세요."
      };

      // JSON 데이터 파싱 후 상태값 매핑
      setCount(mockJsonResponse.current_count);
      setUiState(mockJsonResponse.ui_state as 'Normal' | 'Warning');
      setLineColor(mockJsonResponse.line_color);

      // Warning 플래그 감지 시 무선 이어폰 채널로 즉시 TTS 음성 출력
      if (mockJsonResponse.ui_state === "Warning") {
        Speech.speak(mockJsonResponse.tts_text, {
          language: 'ko',
          rate: 1.0, // 말하기 속도
        });
      }
    }, 4000);

    return () => clearInterval(mockInterval);
  }, [isCalibrated, count]);

  // 3. 캘리브레이션 중일 때 보여줄 화면
  if (!isCalibrated) {
    return (
      <View style={styles.darkContainer}>
        <ActivityIndicator size="large" color="#FFD700" />
        <Text style={styles.calibrationText}>마이티처 동적 캘리브레이션 진행 중...</Text>
        <Text style={styles.progressText}>{calibrationProgress}%</Text>
        <Text style={styles.subSubText}>정면 거울을 보고 편안하게 서 주세요. 신체 가동 범위(ROM)를 학습 중입니다.</Text>
      </View>
    );
  }

  // 4. 실제 운동 수행 상태 UI 화면
  return (
    <View style={styles.container}>
      {/* 백엔드가 보낼 실시간 카메라 피드가 들어올 영역 (현재는 가짜 카메라 배경 배치) */}
      <View style={styles.cameraPlaceholder}>
        <Text style={styles.cameraText}>[ 실시간 카메라 피드 스트리밍 영역 ]</Text>
        
        {/* 기획서 스펙: 가변 컬러 시스템 적용된 SVG 골격 레이어 구현 */}
        <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
          {/* 가이드 서클 (머리 위치 축) */}
          <Circle cx="50%" cy="25%" r="40" stroke={lineColor} strokeWidth="4" fill="none" />
          {/* 중심 척추축 정렬선 */}
          <Line x1="50%" y1="32%" x2="50%" y2="60%" stroke={lineColor} strokeWidth="5" />
          {/* 고관절-무릎 링크축 */}
          <Line x1="50%" y1="60%" x2="35%" y2="75%" stroke={lineColor} strokeWidth="5" />
          <Line x1="50%" y1="60%" x2="65%" y2="75%" stroke={lineColor} strokeWidth="5" />
          {/* 무릎-발목 하강축 */}
          <Line x1="35%" y1="75%" x2="35%" y2="90%" stroke={lineColor} strokeWidth="5" />
          <Line x1="65%" y1="75%" x2="65%" y2="90%" stroke={lineColor} strokeWidth="5" />
        </Svg>

        {/* 상단 정량 카운팅 스코어보드 */}
        <View style={styles.scoreBoard}>
          <Text style={styles.scoreTitle}>SQUAT COUNT</Text>
          <Text style={styles.scoreNumber}>{count} <Text style={styles.unitText}>회</Text></Text>
        </View>
      </View>

      {/* 기획서 스펙: 고대비 암전 대시보드 및 블랙 팝업 박스 (가독성 가치 창출) */}
      <View style={styles.dashboard}>
        <View style={[styles.statusBadge, { backgroundColor: uiState === 'Warning' ? '#FF0000' : '#00FF00' }]}>
          <Text style={styles.badgeText}>{uiState}</Text>
        </View>
        <Text style={styles.dashboardTitle}>AI REAL-TIME COACHING</Text>
        <Text style={styles.coachingSubtitle}>
          {uiState === 'Warning' 
            ? "⚠️ 무릎 외반 변형(Valgus) 위험 감지! 양쪽 발바닥 바깥쪽에 가압하세요."
            : "✅ 안정적인 요추 정렬 상태 유지 중입니다. 템포를 유지하세요."}
        </Text>
      </View>
    </View>
  );
}

// 헬스장 환경 시인성을 극대화한 블랙 앤 앰버/네온 스타일시트 설계
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  darkContainer: {
    flex: 1,
    backgroundColor: '#111111',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  calibrationText: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  progressText: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: 'bold',
    marginVertical: 10,
  },
  subSubText: {
    color: '#888888',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  cameraPlaceholder: {
    flex: 0.75, // 화면의 75%는 카메라 및 AR 오버레이
    backgroundColor: '#1C1C1E',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  cameraText: {
    color: '#3A3A3C',
    fontSize: 16,
    fontWeight: '600',
  },
  scoreBoard: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  scoreTitle: {
    color: '#aaaaaa',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  scoreNumber: {
    color: '#FFD700',
    fontSize: 36,
    fontWeight: 'bold',
  },
  unitText: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  dashboard: {
    flex: 0.25, // 화면의 25%는 블랙 팝업 가독성 대시보드 영역
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    borderTopWidth: 2,
    borderTopColor: '#2C2C2E',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 8,
  },
  badgeText: {
    color: '#000000',
    fontWeight: 'bold',
    fontSize: 12,
  },
  dashboardTitle: {
    color: '#8E8E93',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  coachingSubtitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
  },
});