import { OFFICE_QUESTIONS } from "../../domain/officeSurvey";
import type { Locale } from "../../shared/locale";

interface Question {
  id: string;
  prompt: string;
  options: readonly string[];
}
const englishQuestions = [
  {
    id: "standup", prompt: "Your manager says, “Can we huddle for a minute?” What do you say?",
    options: ["I’ll bring my laptop so we can look at what I’m working on.", "Is everyone getting up? Is the other team coming too?", "Could you message me what it’s about first?", "I’ll bring the notes from the last thread.", "I’ll grab the room before someone else does."],
  },
  {
    id: "lunch", prompt: "The elevator’s here and nobody has picked a lunch spot. What do you do?",
    options: ["I’ll order. Any dietary restrictions?", "You pick. I’ll find us a quiet table.", "What did everyone eat yesterday? I’m seeing some looks.", "I saved everyone’s lunch suggestions from last week.", "I’ll check which table just opened up."],
  },
  {
    id: "handoff", prompt: "Three change requests land just before the deadline. What’s your first reply?",
    options: ["Got it. Going into focus mode. I’ll be back when it’s done.", "Send the file. I’ll make the edits, line up reviews and update the team.", "First one’s on its way. What’s next?", "I’ll queue the changes so they’re ready first thing.", "I have all three requests filed by thread."],
  },
  {
    id: "printer", prompt: "Five minutes to the meeting and the printer’s jammed. What’s the plan?",
    options: ["I’ll try another floor. The stairs are faster!", "We can use my screen. I’ve got everything open.", "Someone cancel the print job. I’ll share the file and call for help.", "I’ll put the file on the meeting-room screen. I’m at the door.", "I sent a backup copy last night. Check your inbox."],
  },
  {
    id: "leaving", prompt: "You’re heading home when the next team asks, “Still at your desk?”",
    options: ["Yes. Is anyone else still here?", "I’m by the elevator. Should I run back?", "I have my laptop and charger with me. Where do you need me?", "I’ve queued my reply for tomorrow morning.", "I’ll forward the thread before I go."],
  },
] as const satisfies readonly Question[];

export const questionsFor = (locale: Locale): readonly Question[] => locale === "en" ? englishQuestions : OFFICE_QUESTIONS;
