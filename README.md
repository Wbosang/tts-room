# 같이 듣는 방송

글을 보내면 접속한 모든 기기가 음성으로 읽어주는 페이지.

- 방 열쇠는 주소의 `#` 뒤에만 있습니다. 저장소에 적지 마세요.
- 메시지는 AES-GCM으로 암호화해 공개 중계 서버(MQTT 3곳, ntfy.sh)로 보냅니다.
- 이름 있는 목소리를 쓰면 읽을 문장이 Hugging Face 공개 Space로 **암호화되지 않은 내용 그대로** 전달됩니다. 기기 목소리는 전달하지 않습니다.
- 코드 구성: `index.html` 화면·전송·음성 요청, `script.js` 목소리 목록과 읽기 규칙, `player.js` 음높이·속도·효과·효과음, `samples/` 미리 듣기 견본.
- 스크립트를 고치면 `index.html`의 `?v=` 숫자를 같이 올리세요.

## 쓰는 것들

- [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) (OpenRAIL-M, 사용 제한 조건 있음)
- 공개 Space: [arjunbroepic/supertonic-3-cpu](https://huggingface.co/spaces/arjunbroepic/supertonic-3-cpu), [sam749/supertonic3-custom-styles](https://huggingface.co/spaces/sam749/supertonic3-custom-styles)
- MQTT.js 5 (MIT)
