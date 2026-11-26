# Vercel + Neon 운영·배포

## 현재 상태

Next.js App Router와 Node.js Route Handlers, Neon PostgreSQL 구성입니다. 서버 코드는 기존 `worker/` 디렉터리를 유지하지만 Cloudflare 런타임에는 의존하지 않습니다. API 진입점은 `src/app/api/[...path]/route.ts`입니다. 공통 레이아웃·메타데이터는 Server Component, 설문·Canvas·브라우저 저장소는 Client Component입니다. 실제 계정·원격 DB 연결과 배포는 별도 단계이며 로컬 테스트 결과와 구분합니다.

## 최초 연결

1. 기존 Vercel 프로젝트에 `Junghoon-P/pixel-offspring` 저장소를 연결합니다. GitHub 기본 브랜치와 Vercel Production Branch는 `main`, 개발·Preview 브랜치는 `dev`입니다.
2. Storage에서 Neon PostgreSQL을 생성/연결하고 이 프로젝트 전용 DB를 사용합니다. Preview와 Production은 서로 다른 DB/Neon 브랜치를 연결합니다.
3. 아래 서버 환경변수를 설정합니다. `.env.example`은 키 안내이며 실제 비밀 값은 커밋하거나 채팅에 공유하지 않습니다.
4. 원격 DB 스키마를 적용하고 배포한 다음, 생성 중지 상태의 안전한 조회부터 검증합니다. 최종 생성 활성화 후 두 브라우저에서 설문·초대·조합·공유·삭제를 확인합니다.

| 변수 | 값 |
|---|---|
| DATABASE_URL | 연결된 Neon PostgreSQL URL. NEXT_PUBLIC_ 접두사 금지 |
| APP_ORIGIN | `https://pixel-offspring.vercel.app`처럼 경로·마지막 슬래시 없는 정확한 HTTPS 주소 |
| CRON_SECRET | 무작위 32자 이상 비밀 문자열. Vercel Cron이 Bearer 인증에 사용 |
| CREATION_ENABLED | 최초 `false`, DB 검증 후 `true` |

Preview에는 별도의 DB와 운영과 다른 CRON_SECRET을 설정합니다. Vercel의 시스템 환경변수 노출을 켜면 `VERCEL=1`, `VERCEL_ENV=preview`에서 `VERCEL_URL`의 정확한 HTTPS 배포 주소를 Origin과 초대 링크에 사용합니다. Preview 검증은 대시보드의 해당 배포 URL에서 진행합니다. 별칭·커스텀 도메인은 자동 허용하지 않으며, 시스템 배포 호스트가 없거나 잘못되면 설정 오류로 차단합니다. Production은 APP_ORIGIN을 그대로 사용합니다. 요청의 Host/Origin 헤더로 허용 주소를 만들지 않습니다.

Neon 연결의 **Create Database Branch For Deployment → Preview**와 **Require Active Resource Before Deploy**를 켜면 `preview/dev` 등 별도 DB 브랜치가 생성되고 해당 배포에 DB 연결 변수가 주입됩니다. 프로젝트 환경변수 목록에는 원래 연결값이 보여도 배포별 연결값이 우선합니다. 브랜치는 운영 스냅샷에서 시작하므로 생성 이후 쓰기는 분리되지만 기존 데이터의 빈 복사본은 아닙니다. 운영 데이터를 테스트에 복제하면 안 되는 단계에서는 별도 빈 DB로 전환합니다. [Neon 공식 안내](https://neon.com/docs/guides/vercel-managed-integration), [Vercel 시스템 환경변수](https://vercel.com/docs/environment-variables/system-environment-variables).

설정은 `vercel.json`에 기록되어 있습니다. Framework Preset **Next.js**, Build Command **pnpm build**, Node.js **22.x**입니다. 기존 Output Directory Override(`dist`/`dist/client`)는 해제합니다. Next가 페이지·API·정적 파일 라우팅을 생성하므로 SPA rewrite와 includeFiles는 사용하지 않습니다. 결과 페이지는 캐시하지 않는 화면을 렌더링하고, 결과 API가 삭제·만료·존재 여부를 판정합니다. 삭제된 결과의 HTML 응답은200이며 API 응답은410입니다.

## 마이그레이션

Neon 연결 문자열을 로컬 `.env.local`의 DATABASE_URL로 저장한 뒤 실행합니다. 이 명령은 실제 원격 DB를 변경합니다. 대상이 이 프로젝트 전용 DB인지 먼저 확인합니다.

```sh
pnpm db:migrate
```

`0001_postgres.sql`, `0002_evolution.sql`, `0003_office.sql`, `0004_office_recipes.sql`, `0005_office_profiles.sql`, `0006_office_roster.sql`을 순서대로 한 트랜잭션에서 적용합니다. `0003_office`는 같은 익명 세션에 연결되는 회사원 도감과 초대를 `office` 스키마에 생성합니다. `0004_office_recipes`는 회사원 대표·선택·발견 테이블에서 허용하는 조합을 10개로 늘립니다. `0005_office_profiles`는 소유 세션당 사원증 한 건을 저장하는 `office.profiles`를 추가합니다. `0006_office_roster`는 8개 동물, 28개 조합, 문항당 5개 보기를 허용합니다. 기발급 사원증과 초대 기록을 유지합니다. 실행 중 잠금과 버전별 체크섬을 검사합니다. 빌드와 마이그레이션은 독립적입니다.

### 회사원 버전의 Preview 확인

1. `dev`를 푸시한 뒤 해당 커밋의 Vercel Preview 주소를 확인합니다. Preview에 연결된 Neon 브랜치에서 위 마이그레이션을 적용합니다. 운영 전환 시에는 운영 브랜치에도 같은 마이그레이션이 필요합니다.
2. 해당 Preview에서 `/?series=office&from=kakao` 또는 `/?series=office&from=instagram`으로 들어가 첫 결과를 만듭니다. 결과의 초대 버튼으로 복사한 주소에는 `?card=`와 조합 키가 들어갑니다.
3. 로그인하지 않은 브라우저에서 Preview와 카드 이미지를 열 수 있는지 확인합니다. 홈의 공유 미리보기에는 사원증 이미지, 초대에는 보낸 조합 이미지가 표시되어야 합니다. 실제 카카오톡과 인스타그램 DM에서 전달·수신·응답을 확인할 때는 초대를 만든 브라우저와 받는 브라우저를 구분합니다. [카카오의 스크랩 확인 방법](https://devtalk.kakao.com/t/scrap-url/116202)

기존 D1 스키마는 `docs/reference/legacy-d1-schema.sql`에 보관했습니다. 기존 `.wrangler` 데이터는 삭제하지 않았고 PostgreSQL로 자동 이전하지도 않았습니다. 보존해야 할 원격 D1 데이터가 있다면 별도 이전·대조 후 전환해야 합니다.

## 한영판과 검색 공개 범위

한국어와 영어의 홈, 조합실, 공개 도감과 캐릭터·조합 상세가 각 언어의 정규 URL 및 상대 언어 링크를 제공합니다. `/sitemap.xml`에는 이 공개 URL 78개만 포함합니다. 개인 사원증·내 도감·초대·기존 결과와 Preview는 색인 대상에서 제외합니다. 공개 도감 열람은 개인 발견 기록을 만들지 않습니다. 실배포 후 Search Console에서 운영 사이트맵과 대표 한·영 URL의 색인 상태를 확인할 수 있습니다.

## 로컬 실행·검증

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm check
pnpm e2e
pnpm measure
```

`pnpm dev`는 127.0.0.1:5173에서 PGlite PostgreSQL을 `.data/pglite`에 저장합니다. Neon 계정과 원격 비밀 없이 실행합니다. `pnpm e2e`는 5174에 별도의 메모리 DB/서버를 자동 생성하고 종료하며 기존 개발 DB를 사용하지 않습니다. `pnpm measure`도 5175의 독립 서버를 사용합니다. E2E/측정 전에 `pnpm build` 또는 `pnpm check`를 실행합니다. `pnpm preview`와 `pnpm start`는 Next 프로덕션 서버입니다. 로컬 DB를 사용하려면 `PIXEL_LOCAL_DB=true`와 실행 포트에 맞는 `APP_ORIGIN`을 지정합니다. 지정하지 않으면 Neon 운영 환경변수를 요구합니다.

테스트 SQL 엔드포인트 `/api/testing/sql`은 로컬 DB 모드와 무작위 E2E_DB_TOKEN 인증을 모두 요구합니다. 일반 dev 실행에서는 비활성이고 Vercel에서는 VERCEL=1 검사로 환경 플래그에 관계없이404를 반환합니다. 배포 빌드에는 경로가 포함되지만 SQL 실행은 차단됩니다. 개발 서버는 외부에 공개하지 않습니다. PGlite는 SQL/트리거/롤백 검증용이며 Neon의 다중 연결 동시성·네트워크·과금 측정을 대체하지 않습니다.

## 개인정보·삭제·요청 제한

관리 토큰은 SHA-256 해시만 저장하며 운영 쿠키는 `__Host-creature_session`, HttpOnly, Secure, SameSite=Lax입니다. 회사원 사원증은 동물 유형과 다섯 선택지 번호를 별도 테이블에 보관하며 `/api/office/profile`은 본인 세션의 행만 읽고 갱신·삭제합니다. 사원증을 삭제하거나 세션이 정리되면 원답도 지워집니다. 조합 도감·공유 링크·다운로드 이미지에는 설문 원답이 포함되지 않습니다. 기존 v4 성향 검사는 풀이에 사용하는 질문과 선택 문구를 저장합니다. 생성 요청에 8KiB 제한, Zod 검증, 소유권 검사를 적용합니다.

캐릭터 삭제는 PostgreSQL 트리거로 초대·공동 결과를 비공개 처리합니다. 삽입 트랜잭션의 부모 행 잠금과 공개 조회 재검증으로 삭제와 생성의 경합을 처리합니다. 보관 기간은 세션/캐릭터 최대90일, 초대 최대30일, 요청 키24시간, 집계90일입니다.

요청 제한은 PostgreSQL 원자적 upsert로 서버 인스턴스 간 공유합니다. 읽기60회/분, 신규 쓰기30회/분, 세션 발급 IP 해시별30회/분이며 고정 분 단위입니다. 분 경계에서는 연속 요청이 더 허용될 수 있고 월 비용 상한이 아닙니다. 요청 제한 자체에도 DB 쓰기가 발생합니다. 원본 IP 대신 Vercel이 제공하는 `x-vercel-forwarded-for` 값의 해시를 사용합니다.

`CREATION_ENABLED=false`는 신규 생물·초대·조합을 중지하고 기존 결과 조회·삭제·멱등 재조회를 유지합니다. 환경변수 변경 후 재배포해야 하며 배포 전파 시간을 고려해야 합니다.

## 진화 파일럿 집계

회사원 모집 링크는 `/?series=office&from=kakao`와 `/?series=office&from=instagram`입니다. 기존 `/?from=kakao`와 `/?from=instagram`은 `/e/start`의 고양이·감자 조합으로 연결됩니다. 각 채널에서 발신자의 첫 조합 저장 시 A(수신자만 발견)와 B(공동 발견)를 같은 확률로 배정합니다. 같은 발신자가 만든 링크는 모두 같은 조건이고, 다음 친구의 모집 채널은 처음 연 유효 초대에서 이어받습니다. 직접 방문은 공동 진화로 제공하며 실험 비교에서 제외합니다. 도감의 발견은 각 소유자의 세션 만료까지 보관합니다. 상대가 먼저 만료되어도 자신의 그림과 대표 생물은 그대로 볼 수 있습니다.

회사원 통계는 트랜잭션 안에서 `SET LOCAL search_path TO office, public`을 실행한 뒤 같은 집계 SQL을 실행합니다. 기본 `public` 스키마에서는 고양이·감자 파일럿을 집계합니다.

7일 관찰이 끝난 모집분을 Neon SQL Editor 또는 psql에서 [집계 SQL](../scripts/evolution-metrics.sql)로 조회합니다. SQL 맨 위의 `recruit_from`(포함)과 `recruit_until`(미포함)에 실제 모집 시각과 시간대를 입력합니다. 기본값은 보관 중인 전체 모집분입니다. 지표 단위는 익명 브라우저로, 쿠키를 지우거나 기기를 바꾸면 다시 집계될 수 있습니다.

| 열 | 집계 기준 |
|---|---|
| `starters`, `friends_per_starter` | 홈 조합 후 첫 결과가 실제로 표시된 원참여자 수와 1인당 7일 내 초대로 첫 진화를 마친 신규 친구 수. 초대를 보내지 않은 원참여자도 분모에 포함합니다. |
| `first_opens` | 발신자가 첫 결과를 본 시점부터 7일 동안, 아직 이 시리즈 도감이 없는 브라우저가 처음으로 유효한 초대를 연 횟수입니다. 본인 열람·채팅 미리보기·반복 열람은 제외합니다. |
| `first_sender_replies`, `first_sender_reply_rate` | 위 열람자 중 최초 발신자의 초대에서 조합을 선택한 인원과 그 비율입니다. 열람 시각부터 **발신자의 첫 결과 노출 후 7일**까지 양 끝을 포함해 한 명을 한 번 셉니다. 비율은 같은 채널·실험군의 답장 인원 합계를 `first_opens` 합계로 나눕니다. 열람 0건이면 비율은 NULL입니다. 전달됐지만 열리지 않은 링크는 분모에서 제외합니다. |
| `new_friends` | 초대를 통해 첫 진화를 마친 신규 친구를 최초 발신자에게 귀속합니다. 다른 발신자에게만 답했다면 최초 발신자의 신규 친구로는 집계되지만, 최초 발신자에게 보낸 답장 수에는 포함되지 않습니다. |
| `mature_friends`, `forwarding_rate` | 참여 후 7일을 모두 관찰한 신규 친구 수와 그중 자신의 초대로 또 다른 신규 친구의 첫 진화를 만든 비율입니다. |
| `return_rate` | 원참여자 중 첫 결과를 본 뒤 24시간부터 7일 이내 홈·도감·진화 초대를 다시 연 비율입니다. |
| `lift_per_100`, `lift95_low`, `lift95_high` | 같은 모집 채널에서 B가 A보다 데려온 친구 수 차이(원참여자 100명당)와 발신자별 분산을 사용한 정규근사 95% 구간입니다. 한 조건이라도 2명 미만이면 구간을 계산하지 않습니다. |

소규모 관찰분과 본 실험 모집분은 기간을 나눠 조회합니다. 보고서의 확대 기준은 100명당 10명 이상 증가와 신뢰구간 하한 0 초과입니다. 예비 관찰로 표본과 기준을 확정한 뒤 판정합니다. 초대 링크는 최대 30일이고 도감과 관련 기록은 익명 세션의 90일 보관 정책을 따르므로 해당 모집분이 만료되기 전에 집계합니다.

## 예약 정리·복구

Vercel Cron이 매일03:00 UTC에 `/api/cron/cleanup`을 호출합니다. CRON_SECRET 없는 호출은401, GET 이외는405로 거부합니다. 만료는 조회 즉시 적용되고 물리 정리는 예약 실행 시점에 수행됩니다. 재실행해도 안전하며 오래된 요청 제한 버킷도 정리합니다. 실행 시간이 함수 한도를 넘지 않는지 실제 데이터 규모에서 확인해야 합니다.

배포 전 Neon 플랜의 복원 보관 범위와 백업을 확인합니다. 백업은 비공개 저장소에 보관하고 Git에 올리지 않습니다. 앱 오류는 Vercel 이전 배포로 롤백하되 DB를 자동 되돌리지 않습니다. DB 복구는 생성 중지 → 격리 DB 복원 → 백업 이후 삭제·만료 상태 재적용 → 초대/결과/삭제 검증 → DATABASE_URL 전환 순서입니다. 실제 원격 복구는 아직 검증하지 않았습니다.
