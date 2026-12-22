import { useTranslations } from "next-intl";
import HeroReel from "./hero/HeroReel";
import GoldSeal from "./hero/GoldSeal";
import { HeroCopy, HeroFacts, type HeroFact } from "./hero/HeroCopy";
import { isSnowSeason } from "./hero/season";

export type { HeroFact };

/**
 * 1-bo'lim: HERO — restoranning promo videosi (9:16, Reels) oltin ramkali "osma o'ram"da, fonda — shu videoning
 * xira nusxasi; qish oylarida — yog'ayotgan qor. To'liq ekran, shaffof header ostidan boshlanadi; qorong'i/yorug' temada bir xil (doim tungi qatlamlar).
 *
 * Bu fayl — server qismi: matnlar (sarlavha, tugmalar, raqamlar) server'da render bo'ladi, video va boshqaruv —
 * `hero/HeroReel` (client). Tuzilish: `hero/` papkasi (reel — video fayllari, HeroCopy — matn, GoldSeal — muhr).
 */

type Props = {
  tag: string;
  lines: string[];
  /** Kursiv oltin qator indeksi */
  accentLine: number;
  sub: string;
  /** zh tilida sarlavha mo'yqalam shriftida */
  cnHeadline: boolean;
  bookLabel: string;
  menuLabel: string;
  facts: HeroFact[];
  hours: { value: string; label: string };
  sticker: { ring: string; center: string } | null;
  /** Pastki to'lqin rangi — keyingi bo'lim foni */
  waveClass?: string;
};

export default function Hero({ tag, lines, accentLine, sub, cnHeadline, bookLabel, menuLabel, facts, hours, sticker, waveClass = "text-paper" }: Props) {
  const t = useTranslations("Home2");

  return (
    <HeroReel
      labels={{
        video: t("heroVideo"),
        play: t("heroPlay"),
        pause: t("heroPause"),
        soundOn: t("heroSoundOn"),
        soundOff: t("heroSoundOff"),
        scroll: t("heroScroll"),
      }}
      copy={<HeroCopy tag={tag} lines={lines} accentLine={accentLine} sub={sub} cnHeadline={cnHeadline} bookLabel={bookLabel} menuLabel={menuLabel} />}
      facts={<HeroFacts facts={facts} hours={hours} />}
      seal={sticker ? <GoldSeal ring={sticker.ring} center={sticker.center} /> : null}
      waveClass={waveClass}
      snow={isSnowSeason()}
    />
  );
}
