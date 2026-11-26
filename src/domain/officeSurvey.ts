import { z } from "zod";
import { officeAnimal, type OfficeAnimal } from "./office";

const answer = z.literal([0, 1, 2, 3, 4]);
export const officeAnswers = z.tuple([answer, answer, answer, answer, answer]);
export type OfficeAnswers = z.infer<typeof officeAnswers>;
export const officeProfile = z.strictObject({
  animal: officeAnimal,
  answers: officeAnswers,
});
export interface OfficeProfile extends z.infer<typeof officeProfile> {}

interface SurveyQuestion {
  id: string;
  prompt: string;
  options: readonly [string, string, string, string, string];
  votes: readonly [Vote, Vote, Vote, Vote, Vote];
}
type Vote = readonly [OfficeAnimal, 1 | 2 | 3];

const questions = [
  {
    id: "standup",
    prompt: "팀장님이 갑자기 “잠깐 모일까요?” 한다. 내 첫마디는?",
    options: ["노트북 챙겨 갈게요. 보던 거 같이 보시죠.", "다들 일어나셨어요? 옆 팀까지 가는 거예요?", "무슨 얘긴지 메신저로 먼저 알려 주실래요?", "지난번 메일 찾아서 가져갈게요.", "제가 먼저 가서 회의실 잡을게요."],
    votes: [["snail", 1], ["meerkat", 3], ["turtle", 1], ["squirrel", 1], ["gecko", 2]],
  },
  {
    id: "lunch",
    prompt: "점심 메뉴를 못 정한 채 엘리베이터가 도착했다. 나는?",
    options: ["제가 주문 넣을게요. 못 드시는 거 있는 분?", "먼저 정해 주세요. 전 조용한 자리 하나 잡을게요.", "어제 뭐 드셨어요? 다들 표정이 좀 미묘한데.", "지난주에 다들 보내 준 메뉴 목록 있어요.", "빈 테이블 생겼나 제가 보고 올게요."],
    votes: [["octopus", 1], ["turtle", 2], ["meerkat", 1], ["squirrel", 2], ["gecko", 3]],
  },
  {
    id: "handoff",
    prompt: "마감 직전, 수정 요청 세 개가 동시에 왔다. 첫 답장은?",
    options: ["확인했어요. 잠깐 집중 모드 켜고 끝나면 나올게요.", "파일 주세요. 수정하면서 검토 요청이랑 공지도 같이 돌릴게요.", "일단 하나 보내고요. 다음 거 주세요. 바로 또 갑니다.", "아침에 바로 받을 수 있게 예약 걸어 둘게요.", "세 건 다 메일별로 모아 뒀어요."],
    votes: [["turtle", 3], ["octopus", 3], ["hamster", 3], ["owl", 3], ["squirrel", 1]],
  },
  {
    id: "printer",
    prompt: "회의 5분 전인데 프린터가 멈췄다. 뭐라고 할까?",
    options: ["다른 층 갔다 올게요. 계단이 더 빨라요!", "제 노트북 화면으로 보시죠. 자료 다 열어 뒀어요.", "한 분은 출력 취소해 주세요. 전 파일 공유하고 기사님 부를게요.", "전 회의실 문 앞이에요. 화면에 띄워 둘게요.", "어젯밤 백업본 보냈어요. 메일에 있을 거예요."],
    votes: [["hamster", 1], ["snail", 2], ["octopus", 2], ["gecko", 1], ["owl", 2]],
  },
  {
    id: "leaving",
    prompt: "퇴근하려는데 옆 팀에서 “아직 자리세요?”라고 물었다.",
    options: ["네, 근데 혹시 다른 분들도 아직 계세요?", "엘리베이터 앞인데요. 다시 뛰어갈까요?", "노트북이랑 충전기 다 들고 나왔어요. 어디로 갈까요?", "답장은 내일 아침으로 예약해 뒀어요.", "나가기 전에 메일 묶어서 전달할게요."],
    votes: [["meerkat", 2], ["hamster", 2], ["snail", 3], ["owl", 2], ["squirrel", 3]],
  },
] as const satisfies readonly SurveyQuestion[];

export const OFFICE_QUESTIONS = questions.map(({ id, prompt, options }) => ({ id, prompt, options }));

export const scoreOfficeAnswers = (answers: OfficeAnswers): OfficeAnimal => {
  const votes = answers.map((choice, i) => questions[i].votes[choice]);
  const scores = new Map<OfficeAnimal, { count: number; strength: number }>();
  for (const [animal, strength] of votes) {
    const prior = scores.get(animal);
    scores.set(animal, { count: (prior?.count ?? 0) + 1, strength: (prior?.strength ?? 0) + strength });
  }
  // Stable sorting preserves the first matching answer when both count and strength tie.
  return [...scores].sort(([, a], [, b]) => b.count - a.count || b.strength - a.strength)[0][0];
};
