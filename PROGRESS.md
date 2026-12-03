# t200 4·5번 (첫 로그인 서버 대기 / 시작하기 반응) 작업 일지
- 12/03 23:24 KST 클론 생성, main=2fcc2b1(v294) 확인
- 12/03 23:32 KST 원인 조사(라이브, 빈 브라우저, 방 9로 바꿔 접속): 출발 클릭→게임 8.4~12.0초. 서버 접속(ws open+welcome)은 0.6~1.0초뿐. 클릭 직후 버튼 변화 0 (숨은 #go 글자만 바뀜). 진짜 원인=처음 보는 브라우저의 3D 셰이더 컴파일(긴 작업 6.2~9.5초, getShaderInfoLog/acquireProgram)이 출발 직후 첫 프레임에 몰림. 도구: /workspace/work-t200-start/tools/measure.js, before*.json
