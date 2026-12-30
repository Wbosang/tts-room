# 같이 듣는 방송

글을 보내면 접속한 모든 기기가 음성으로 읽어주는 페이지.

- 방 열쇠는 주소의 `#` 뒤에만 있습니다. 저장소에 적지 마세요.
- 메시지와 음성은 AES-GCM으로 암호화해 공개 중계 서버(MQTT 3곳, ntfy.sh)로 보냅니다.
- 고급 목소리는 켠 기기의 브라우저 안에서 만들어지고, 나머지 기기는 그 음성을 받아 재생합니다.
- 코드 구성: `index.html` 화면과 전송, `script.js` 목소리 목록·문법·읽기 규칙, `player.js` 효과와 효과음, `worker.js`·`synth.js` 음성 합성.
- 스크립트를 고치면 `index.html`의 `?v=`와 `VER` 숫자를 같이 올리세요.

## 쓰는 것들

- [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (OpenRAIL-M, 사용 제한 조건 있음), int8 변환본 [sherpa-onnx](https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11)
- ONNX Runtime Web (MIT), lamejs (LGPL-3.0), MQTT.js 5 (MIT)
