import { LoginForm } from "./login-form";
import { BackLink } from "@/components/back-link";
import { Logo } from "@/components/logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { smsAvailable } from "@/lib/sms";
import { safeNextPath } from "@/lib/safe-next";
import { getT } from "@/lib/i18n/server";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const t = await getT();

  return (
    <main data-full-screen className="flex min-h-dvh flex-1">
      <div className="relative hidden w-[45%] overflow-hidden lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero-skyline.jpg" alt="" className="absolute inset-0 size-full object-cover object-[72%_50%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-10 text-primary-foreground">
          <h2 className="font-serif text-5xl leading-[1.08] font-semibold">{t("Make time for what matters.")}</h2>
          <p className="max-w-sm text-primary-foreground/85">{t("Book trusted places in Baku in just a few clicks.")}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-4 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitcher />
        </div>
        <div className="mx-auto w-full max-w-sm py-8 sm:my-auto sm:py-10">
          <BackLink />
          <h1 className="mb-6 font-serif text-3xl font-semibold">{t("Sign in")}</h1>
          <LoginForm next={safeNextPath(next) ?? undefined} smsReady={smsAvailable()} />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t("The same sign-in works for customers, staff and business owners.")}
          </p>
        </div>
      </div>
    </main>
  );
}
