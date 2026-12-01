import { fill } from "@/i18n";
import type { SlideProps } from "./types";
import { Avatar, flag, Headline, Lead, SlideFrame } from "./ui";

export function IntroSlide({ data, dict, locale }: SlideProps) {
  const { user } = data;
  return (
    <SlideFrame kicker={dict.brand.name} background={user.coverUrl}>
      <div className="flex items-center gap-4">
        <Avatar url={user.avatarUrl} />
        <div className="min-w-0">
          <p className="truncate text-3xl font-bold">{user.username}</p>
          <p className="text-zinc-300">
            {flag(user.countryCode)} {user.countryCode}
            {user.teamName && <> · {user.teamName}</>}
          </p>
        </div>
      </div>
      <Headline>{fill(dict.slides.intro.title, { name: user.username }, locale)}</Headline>
      <Lead>{dict.brand.slogan}</Lead>
    </SlideFrame>
  );
}
