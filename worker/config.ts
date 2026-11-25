import { z } from "zod";
const schema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => /^postgres(ql)?:\/\//.test(value)),
  APP_ORIGIN: z
    .string()
    .url()
    .refine((value) => {
      const url = new URL(value);
      return (
        url.protocol === "https:" &&
        url.origin === value &&
        !url.username &&
        !url.password
      );
    }),
  CREATION_ENABLED: z.enum(["true", "false"]).default("false"),
  CRON_SECRET: z.string().min(32),
});
export interface RuntimeConfig {
  DATABASE_URL: string;
  APP_ORIGIN: string;
  CREATION_ENABLED: string;
  CRON_SECRET: string;
}
export const configuredOrigin = (
  values: Record<string, string | undefined>,
): string | undefined => {
  const isPreview = values.VERCEL === "1" && values.VERCEL_ENV === "preview";
  if (!isPreview) return values.APP_ORIGIN;
  const host = z
    .string()
    .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/)
    .safeParse(values.VERCEL_URL);
  if (!host.success) throw new Error("Server environment is not configured");
  return `https://${host.data}`;
};
export const LOCAL_APP_ORIGIN = "http://127.0.0.1:5173";
export const metadataOrigin = (values: Record<string, string | undefined>): string => {
  const local = values.VERCEL !== "1" && (values.NODE_ENV === "development" || values.PIXEL_LOCAL_DB === "true");
  return configuredOrigin(values) ?? (local ? LOCAL_APP_ORIGIN : "https://pixel-offspring.vercel.app");
};
export const readConfig = (
  values: Record<string, string | undefined>,
): RuntimeConfig => {
  const result = schema.safeParse({
    ...values,
    APP_ORIGIN: configuredOrigin(values),
  });
  if (!result.success) throw new Error("Server environment is not configured");
  return result.data;
};
