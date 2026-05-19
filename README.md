# Astronet

연세대학교 천문우주학과 학부생 홈페이지 프로젝트입니다.

## 구성

- `frontend`: React Router 7 기반 웹 앱
- `backend`: FastAPI 기반 API 서버
- `db`: PostgreSQL

```text
.
├── frontend/                 # 웹 프론트엔드
├── backend/                  # Python 백엔드
│   └── src/astronet/         # 백엔드 애플리케이션 코드
├── docker-compose.yml        # 로컬 개발용 Docker Compose
├── package.json              # 루트 명령어
└── pnpm-workspace.yaml       # pnpm 워크스페이스 설정
```

## 시작하기

Docker를 사용하면 한 번에 실행할 수 있습니다.

```bash
docker compose up --build
```

실행 후 접속 주소:

- 프론트엔드: http://localhost:5173

백엔드는 외부에 공개하지 않으며, 프론트엔드 서버를 거쳐야만 `http://backend:8000` 접근 가능하도록 설정합니다.

종료:

```bash
docker compose down
```

## 로컬 실행

Docker 없이 실행할 때만 사용합니다.

```bash
pnpm setup
pnpm dev
```

백엔드는 별도 터미널에서 실행합니다.

```bash
cd backend
uv run astronet-backend
```

이 경우에만 백엔드 문서를 http://localhost:8000/docs 에서 볼 수 있습니다.

## 자주 쓰는 명령어

| 명령어 | 설명 |
| --- | --- |
| `pnpm setup` | 프론트엔드와 백엔드 의존성 설치 |
| `pnpm dev` | 프론트엔드 개발 서버 실행 |
| `pnpm build` | 프론트엔드 빌드 |
| `pnpm check` | 타입 검사와 백엔드 테스트 실행 |
| `pnpm format` | 프론트엔드 코드 포맷 |

## 환경 변수

예시 파일을 복사해서 사용합니다.

```bash
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Docker Compose는 개발용 기본값을 포함하고 있어 처음 실행할 때 별도 설정이
필요하지 않습니다.

## 컨벤션

브랜치 이름:

```text
<type>/<issue-number>-<short-description>
```

예시:

- `feat/12-add-login`
- `fix/18-health-check`
- `docs/21-update-readme`

커밋 메시지:

```text
<type>(<scope>): <summary>
```

예시:

- `feat(frontend): add login page`
- `fix(backend): update health check`
- `docs(readme): simplify setup guide`

자주 쓰는 타입:

- `feat`: 기능 추가
- `fix`: 버그 수정
- `docs`: 문서 수정
- `refac`: 구조 개선
- `test`: 테스트
- `chore`: 설정, 의존성, 기타 작업

이슈는 `.github/ISSUE_TEMPLATE`의 템플릿을 사용합니다.
