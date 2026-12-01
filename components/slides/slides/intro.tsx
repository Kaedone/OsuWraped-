import { fill } from "@/i18n";
import { fitSize } from "../format";
import { initials } from "../summary-stats";
import type { SlideProps } from "./types";
import { Avatar, css, Mark, rise, Slide, Slider } from "./ui";

export function IntroSlide({ data, dict, locale }: SlideProps) {
  const { user } = data;
  return (
    <Slide>
      <Slider shape={{ d: "M14 104 C10 70 46 92 48 62 C49 50 60 44 70 54", head: [14, 104] }} />
      <p className={`${css.logo} ${rise()}`}>
        <Mark />
        {dict.brand.name}
      </p>
      <Avatar url={user.avatarUrl} fallback={initials(user.username)} className={css.introAv} />
      <div className={css.bottom}>
        <p
          className={`${css.big} ${css.bigWrap} ${rise(2)}`}
          style={{ fontSize: fitSize(`${user.username},`, 9.8, 6) }}
        >
          {fill(dict.slides.intro.title, { name: user.username }, locale)}
        </p>
        <p className={`${css.t} ${rise(3)}`}>
          {dict.slides.intro.body} {dict.brand.slogan}
        </p>
      </div>
    </Slide>
  );
}
