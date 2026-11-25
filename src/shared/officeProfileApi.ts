import { z } from "zod";
import { officeAnswers, officeProfile, type OfficeProfile } from "../domain/officeSurvey";
import { removeSessionValue } from "./sessionStorage";
import { api, ensureSession } from "./api";

export const OFFICE_DRAFT_KEY = "office-survey.v1.draft";
const PROFILE = "/api/office/profile";
export const fetchOfficeProfile = (): Promise<OfficeProfile | null> => api(PROFILE, officeProfile.nullable());
export const saveOfficeProfile = async (values: number[]): Promise<OfficeProfile> => {
  const answers = officeAnswers.parse(values);
  await ensureSession();
  return api(PROFILE, officeProfile, "POST", { answers });
};
export const deleteOfficeProfile = async (): Promise<void> => {
  await api(PROFILE, z.undefined(), "DELETE");
  removeSessionValue(OFFICE_DRAFT_KEY);
};
