# 미니플랜

두 사람이 함께 쓰는 여행 계획 PWA. 5분 단위 타임테이블 · 지도 · 장소 · 예약 파일 · 예산.

- React + Vite, Leaflet(OpenStreetMap), GitHub Pages
- 데이터와 예약 파일은 별도의 **비공개** GitHub 저장소(`src/config.js`의 `DATA_REPO`)에 JSON/파일로 저장
- 로그인 없음: 그 저장소 하나만 읽고 쓰는 fine-grained 토큰을 링크(`#k=...`)로 한 번 열면 기기에 저장
- 30초마다, 그리고 앱을 다시 볼 때 동기화. 오프라인에서도 마지막 데이터와 예약 파일을 볼 수 있음
- 아이폰 Safari → 공유 → 홈 화면에 추가

## 처음 설정

1. 비공개 데이터 저장소를 만들고 `DATA_REPO`에 적기
2. GitHub → Settings → Developer settings → Fine-grained token: 그 저장소만, Contents: Read and write
3. (선택) 초기 데이터: `src/data/seed.local.js`를 두고 `MINIPLAN_KEY=토큰 npm run push-seed`
4. 이 저장소를 push → Settings → Pages → Source: GitHub Actions
5. `https://<user>.github.io/miniplan/#k=<토큰>` 링크를 사용할 사람에게만 전달

## 개발

```
npm install
npm run dev      # 토큰 없이 열면 seed.local.js로 이 기기에서만 동작
npm run build
```
