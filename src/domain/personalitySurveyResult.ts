import { matchCharacter } from "./characterPersonality";
import { comicRecipe } from "./comicCatalog";
import { hasPersonalityArt } from "./personalityArt";
import { describePersonality } from "./personalityReading";
import type { AnswerEvidence, Profile, Recipe, Traits } from "./model";

export interface PersonalitySurveyResult {
  traits: Traits;
  recipe: Recipe;
  profile: Profile;
}

export const buildPersonalityResult = (traits: Traits, evidence?: AnswerEvidence[]): PersonalitySurveyResult => {
  const match = matchCharacter(traits);
  const reading = describePersonality(traits);
  return {
    traits,
    recipe: { ...comicRecipe(match.body), ...(hasPersonalityArt(match.body) ? { portraitStyle: "personality" } : {}) },
    profile: {
      typeId: match.typeId,
      name: match.name,
      characterMatch: match.characterMatch,
      reading,
      ...(evidence ? { evidence } : {}),
      description: reading.axes.slice(0, 4).map(axis => axis.summary).join(". ") + ".",
      ability: reading.strength,
    },
  };
};
