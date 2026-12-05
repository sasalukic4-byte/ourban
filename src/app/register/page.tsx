import { RegisterForm } from "./register-form";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { role } = await searchParams;
  return <RegisterForm initialRole={role === "LOCAL" ? "LOCAL" : "TOURIST"} />;
}
