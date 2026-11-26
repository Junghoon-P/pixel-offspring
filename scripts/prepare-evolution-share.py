"""Render the pilot's chat preview and silent vertical story from the game's original artwork."""
import argparse
import json
import os
import subprocess
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "public/creatures"
DEST = ROOT / "evolution/mouse"
INK, PAPER = "#181818", "#ffffff"

@lru_cache(maxsize=96)
def font(size):
    candidates = [os.environ.get("PIXEL_KOREAN_FONT"), "/System/Library/Fonts/AppleSDGothicNeo.ttc",
                  "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"]
    path = next((Path(item) for item in candidates if item and Path(item).is_file()), None)
    if not path:
        raise SystemExit("Set PIXEL_KOREAN_FONT to a font with Korean glyphs")
    return ImageFont.truetype(str(path), size, index=6 if path.name == "AppleSDGothicNeo.ttc" else 0)

def label(draw, xy, value, size, anchor="la"):
    draw.text(xy, value, font=font(size), fill=INK, anchor=anchor)

def sprite(canvas, key, rect, directory=DEST):
    x,y,w,h=rect
    with Image.open(directory / f"{key}.webp") as image:
        art=image.convert("RGBA")
    art=art.crop(art.getbbox())
    art.thumbnail((w,h),Image.Resampling.LANCZOS)
    canvas.paste(art,(x+(w-art.width)//2,y+(h-art.height)//2),art)

def make_card():
    card=Image.new("RGB",(1200,630),PAPER)
    sprite(card,"escape",(634,34,540,552))
    draw=ImageDraw.Draw(card)
    label(draw,(56,54),"조합 진화 도감",29)
    label(draw,(54,171),"계획적 탈주범",61)
    label(draw,(54,256),"너라면 어디로 튈래?",55)
    draw.line((56,407,579,407),fill=INK,width=3)
    label(draw,(56,441),"커피 사러 가기",32)
    label(draw,(56,494),"흔적 없이 사라지기",32)
    card.save(DEST/"evolution-invite.png",optimize=True)

def story_frame(index):
    frame=Image.new("RGB",(720,1280),PAPER)
    draw=ImageDraw.Draw(frame)
    label(draw,(50,75),"조합 진화 도감",36)
    if index==0:
        label(draw,(48,154),"고양이와 감자가 만나면?",50)
        sprite(frame,"cat",(36,389,270,410))
        sprite(frame,"potato",(416,389,267,410))
        label(draw,(360,609),"+",48,"mm")
        label(draw,(360,1004),"상자 썰매 고양이 × 체크리스트 감자",35,"mm")
    else:
        label(draw,(48,154),["","계획적 탈주범 등장","너라면 어디로 튈래?"][index],52)
        sprite(frame,"escape",(69,345,586,515))
        if index==1:
            label(draw,(360,1007),"계획대로 안 할 계획까지 세웠다.",38,"mm")
        else:
            label(draw,(360,993),"개구리와 커피 사러 가기",38,"mm")
            label(draw,(360,1063),"유령과 흔적 없이 사라지기",38,"mm")
    return frame

def make_story(frame_for=story_frame, output=DEST/"evolution-story.mp4"):
    with TemporaryDirectory() as path:
        temp=Path(path)
        for index in range(3):
            frame_for(index).save(temp/f"{index}.png")
        (temp/"frames.txt").write_text("file '0.png'\nduration 1.5\nfile '1.png'\nduration 2\nfile '2.png'\nduration 2.5\nfile '2.png'\n")
        subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","concat","-safe","0",
                        "-i",str(temp/"frames.txt"),"-vf","fps=24,format=yuv420p","-t","6","-an",
                        "-c:v","libx264","-crf","20","-movflags","+faststart",str(output)],check=True)

OFFICE = ROOT / "evolution/office"


TITLES = {
    "ko": {"badge": "동물회사 사원증", "survey": "동물회사 사원증 발급실", "intro": ("회사에서 나는", "어떤 동물일까?"),
           "quiz": "회사 상황 다섯 개로 만나는 내 사원증", "at_desk": "혹시 지금 자리세요?", "team": "우리 팀에서 둘을 합치면?",
           "sent": "동료가 보낸 짤", "reply": "너라면 어떤 조합이야?", "pick": "우리 팀을 닮은 두 사원을 골라줘."},
    "en": {"badge": "Employee ID", "survey": "Employee ID desk", "intro": ("What's your", "office animal?"),
           "quiz": "Five questions for your employee ID", "at_desk": "At your desk?", "team": "Which two are on your team?",
           "sent": "From your coworker", "reply": "Which two would you pick?", "pick": "Pick two from your team."},
}


def office_catalog(locale):
    filename = "officeCopy.json" if locale == "ko" else "officeCopy.en.json"
    return json.loads((ROOT.parents[1] / "src/domain" / filename).read_text())


def output_for(locale):
    return OFFICE if locale == "ko" else OFFICE / locale


def office_text(draw, words, y, size, max_width, x=540, anchor="mm", *, bottom):
    """Keep the established baselines, then shrink only when wrapped lines exceed their box."""
    left = x - max_width / 2 if anchor == "mm" else x
    for point in range(size, 19, -1):
        face = font(point)
        lines = [""]
        for word in words.split():
            candidate = (lines[-1] + " " + word).strip()
            if lines[-1] and draw.textlength(candidate, font=face) > max_width:
                lines.append(word)
            else:
                lines[-1] = candidate
        placed = [(line, (x, y + index * (point + 12))) for index, line in enumerate(lines)]
        boxes = [draw.textbbox(xy, line, font=face, anchor=anchor) for line, xy in placed]
        if any(box[0] < left - 2 or box[2] > left + max_width + 2 or box[3] > bottom for box in boxes):
            continue
        for line, xy in placed:
            draw.text(xy, line, font=face, fill=INK, anchor=anchor)
        return
    raise ValueError(f"Text does not fit shared card: {words}")


def make_badge(animal, copy, labels, dest):
    card = Image.new("RGB", (900, 1100), "#e4e8da")
    draw = ImageDraw.Draw(card)
    draw.rounded_rectangle((62, 62, 838, 1038), radius=32, fill=PAPER, outline=INK, width=5)
    draw.rectangle((68, 110, 832, 195), fill="#ffda45")
    label(draw, (102, 132), labels["badge"], 40)
    draw.rounded_rectangle((700, 146, 790, 166), radius=10, fill=PAPER, outline=INK, width=3)
    sprite(card, animal, (115, 230, 670, 475), OFFICE)
    draw.line((110, 744, 790, 744), fill=INK, width=3)
    office_text(draw, copy["name"], 830, 70, 700, 450, bottom=890)
    office_text(draw, copy["line"], 940, 39, 685, 450, bottom=1017)
    card.save(dest / f"{animal}-badge.png", optimize=True)


def make_survey_preview(labels, dest):
    preview = Image.new("RGB", (1200, 630), "#fffefa")
    draw = ImageDraw.Draw(preview)
    draw.rectangle((668, 0, 1200, 630), fill="#e4e8da")
    with Image.open(dest / "snail-badge.png") as badge:
        badge.thumbnail((438, 555), Image.Resampling.LANCZOS)
        preview.paste(badge, (716, (630 - badge.height) // 2))
    draw.rectangle((55, 76, 86, 88), fill="#ffda45", outline=INK, width=2)
    label(draw, (103, 60), labels["survey"], 31)
    for y, line in zip((183, 276), labels["intro"]):
        office_text(draw, line, y, 77, 590, 50, "la", bottom=y + 98)
    office_text(draw, labels["quiz"], 489, 33, 586, 56, "la", bottom=575)
    preview.save(dest / "office-survey.png", optimize=True)


def make_invite_preview(snail, labels, dest):
    card = Image.new("RGB", (1200, 630), PAPER)
    draw = ImageDraw.Draw(card)
    sprite(card, "snail", (600, 64, 555, 495), OFFICE)
    label(draw, (62, 90), snail["name"], 33)
    office_text(draw, labels["at_desk"], 190, 57, 525, 62, "la", bottom=278)
    office_text(draw, snail["line"], 294, 40, 522, 62, "la", bottom=422)
    draw.line((62, 442, 550, 442), fill=INK, width=2)
    office_text(draw, labels["team"], 481, 32, 510, 62, "la", bottom=600)
    card.save(dest / "office-invite.png", optimize=True)


def make_result_cards(key, copy, labels, dest):
    result = Image.new("RGB", (1080, 1080), PAPER)
    draw = ImageDraw.Draw(result)
    office_text(draw, copy["name"], 115, 68, 964, bottom=162)
    sprite(result, key, (65, 182, 950, 610), OFFICE)
    office_text(draw, copy["line"], 875, 48, 930, bottom=1040)
    result.save(dest / f"{key}-card.png", optimize=True)
    preview = Image.new("RGB", (1200, 630), PAPER)
    draw = ImageDraw.Draw(preview)
    label(draw, (56, 80), labels["sent"], 31)
    office_text(draw, copy["name"], 173, 53, 540, 56, "la", bottom=298)
    office_text(draw, copy["line"], 310, 38, 528, 56, "la", bottom=495)
    label(draw, (56, 515), labels["reply"], 31)
    sprite(preview, key, (605, 50, 548, 530), OFFICE)
    preview.save(dest / f"{key}-preview.png", optimize=True)


def office_story_frame(index, animals, copy, labels):
    image = Image.new("RGB", (720, 1280), PAPER)
    draw = ImageDraw.Draw(image)
    if index == 0:
        office_text(draw, labels["at_desk"], 195, 49, 618, 360, bottom=275)
        sprite(image, "snail", (65, 320, 590, 550), OFFICE)
        office_text(draw, copy["snail"]["name"], 923, 36, 610, 360, bottom=964)
        office_text(draw, copy["snail"]["line"], 1010, 37, 602, 360, bottom=1140)
        return image
    office_text(draw, labels["team"], 186, 46, 630, 360, bottom=270)
    for i, animal in enumerate(animals[(index-1)*4:index*4]):
        x, y = 56 + (i % 2) * 320, 300 + (i // 2) * 337
        sprite(image, animal, (x, y, 286, 242), OFFICE)
        office_text(draw, copy[animal]["name"], y+277, 31, 296, x+143, bottom=y+326)
    office_text(draw, labels["pick"], 1090, 36, 620, 360, bottom=1195)
    return image


def make_office_media(survey_only=False):
    for locale, labels in TITLES.items():
        copy = office_catalog(locale)
        animals = [key for key, item in copy.items() if "hint" not in item]
        assert len(animals) == 8 and len(copy) == 36
        dest = output_for(locale)
        dest.mkdir(exist_ok=True)
        for animal in animals:
            make_badge(animal, copy[animal], labels, dest)
        make_survey_preview(labels, dest)
        if survey_only:
            continue
        make_invite_preview(copy["snail"], labels, dest)
        for key, item in copy.items():
            if key not in animals:
                make_result_cards(key, item, labels, dest)
        make_story(lambda i: office_story_frame(i, animals, copy, labels), dest / "office-story.mp4")


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--office", action="store_true")
    parser.add_argument("--survey", action="store_true")
    args = parser.parse_args()
    if args.survey or args.office:
        make_office_media(survey_only=args.survey)
    else:
        make_card()
        make_story()
