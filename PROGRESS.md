# t200 4·5번 (첫 로그인 서버 대기 / 시작하기 반응) 작업 일지
- 12/03 23:24 KST 클론 생성, main=2fcc2b1(v294) 확인
- 12/03 23:32 KST 원인 조사(라이브, 빈 브라우저, 방 9로 바꿔 접속): 출발 클릭→게임 8.4~12.0초. 서버 접속(ws open+welcome)은 0.6~1.0초뿐. 클릭 직후 버튼 변화 0 (숨은 #go 글자만 바뀜). 진짜 원인=처음 보는 브라우저의 3D 셰이더 컴파일(긴 작업 6.2~9.5초, getShaderInfoLog/acquireProgram)이 출발 직후 첫 프레임에 몰림. 도구: /workspace/work-t200-start/tools/measure.js, before*.json
- 12/03 23:43 KST 고침 1차: 시작하기 즉시 반응(sx2busy/nkBusy), 시작 화면에서 셰이더 조금씩 미리 만들기(scene.traverse 전체), 접속 때 10초 안 서버목록 재사용, preconnect, 느림 안내 6초→2.5초·문구. 로컬 B4: 클릭→표시 0.49초, 클릭→게임 4.4초(긴 작업 2.8초)
