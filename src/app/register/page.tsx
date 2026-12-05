import { RegisterForm } from "./register-form";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { role } = await searchParams;
  const initial = role === "INSIDER" || role === "PRO_GUIDE" ? role : "EXPLORER";
  return <RegisterForm initialRole={initial} />;
}
