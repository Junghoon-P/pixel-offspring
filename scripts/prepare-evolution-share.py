"""Render the pilot's chat preview and silent vertical story from the game's original artwork."""
import argparse
import json
import os
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "public/creatures"
DEST = ROOT / "evolution/mouse"
INK, PAPER = "#181818", "#ffffff"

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


def office_text(draw, words, y, size, max_width, x=540, anchor="mm"):
    lines = [""]
    for word in words.split():
        candidate = (lines[-1] + " " + word).strip()
        if lines[-1] and draw.textlength(candidate, font=font(size)) > max_width:
            lines.append(word)
        else:
            lines[-1] = candidate
    for index, line in enumerate(lines):
        label(draw, (x, y + index * (size + 12)), line, size, anchor)


def make_survey_media():
    copy = json.loads((ROOT.parents[1] / "src/domain/officeCopy.json").read_text())
    yellow, green = "#ffda45", "#e4e8da"
    for animal in ("snail", "meerkat", "turtle", "octopus", "hamster"):
        card = Image.new("RGB", (900, 1100), green)
        draw = ImageDraw.Draw(card)
        draw.rounded_rectangle((62, 62, 838, 1038), radius=32, fill=PAPER, outline=INK, width=5)
        draw.rectangle((68, 110, 832, 195), fill=yellow)
        label(draw, (102, 132), "동물회사 사원증", 40)
        draw.rounded_rectangle((700, 146, 790, 166), radius=10, fill=PAPER, outline=INK, width=3)
        sprite(card, animal, (115, 230, 670, 475), OFFICE)
        draw.line((110, 744, 790, 744), fill=INK, width=3)
        label(draw, (450, 830), copy[animal]["name"], 70, "mm")
        office_text(draw, copy[animal]["line"], 940, 39, 685, 450)
        card.save(OFFICE / f"{animal}-badge.png", optimize=True)
    preview = Image.new("RGB", (1200, 630), "#fffefa")
    draw = ImageDraw.Draw(preview)
    draw.rectangle((668, 0, 1200, 630), fill=green)
    with Image.open(OFFICE / "snail-badge.png") as badge:
        badge.thumbnail((438, 555), Image.Resampling.LANCZOS)
        preview.paste(badge, (716, (630 - badge.height) // 2))
    draw.rectangle((55, 76, 86, 88), fill=yellow, outline=INK, width=2)
    label(draw, (103, 60), "동물회사 사원증 발급실", 31)
    label(draw, (50, 183), "회사에서 나는", 77)
    label(draw, (50, 276), "어떤 동물일까?", 77)
    label(draw, (56, 489), "회사 상황 다섯 개로 만나는 내 사원증", 33)
    preview.save(OFFICE / "office-survey.png", optimize=True)


def make_office_media():
    make_survey_media()
    copy_file = ROOT.parents[1] / "src/domain/officeCopy.json"
    copy = json.loads(copy_file.read_text())
    card = Image.new("RGB", (1200, 630), PAPER)
    draw = ImageDraw.Draw(card)
    sprite(card, "snail", (600, 64, 555, 495), OFFICE)
    label(draw, (62, 90), "달팽이 사원", 33)
    label(draw, (62, 190), "혹시 지금 자리세요?", 57)
    label(draw, (62, 294), copy["snail"]["line"], 40)
    draw.line((62, 442, 550, 442), fill=INK, width=2)
    label(draw, (62, 481), "우리 팀에서 둘을 합치면?", 32)
    card.save(OFFICE / "office-invite.png", optimize=True)
    animals = ("snail", "meerkat", "turtle", "octopus", "hamster")
    for key in (item for item in copy if item not in animals):
        result = Image.new("RGB", (1080, 1080), PAPER)
        draw = ImageDraw.Draw(result)
        label(draw, (540, 115), copy[key]["name"], 68, "mm")
        sprite(result, key, (65, 182, 950, 610), OFFICE)
        office_text(draw, copy[key]["line"], 875, 48, 930)
        result.save(OFFICE / f"{key}-card.png", optimize=True)
        preview = Image.new("RGB", (1200, 630), PAPER)
        draw = ImageDraw.Draw(preview)
        label(draw, (56, 80), "동료가 보낸 짤", 31)
        office_text(draw, copy[key]["name"], 173, 53, 540, 56, "la")
        office_text(draw, copy[key]["line"], 310, 38, 528, 56, "la")
        label(draw, (56, 515), "너라면 어떤 조합이야?", 31)
        sprite(preview, key, (605, 50, 548, 530), OFFICE)
        preview.save(OFFICE / f"{key}-preview.png", optimize=True)

    def office_frame(index):
        image = Image.new("RGB", (720, 1280), PAPER)
        draw = ImageDraw.Draw(image)
        prompt = ("혹시 지금 자리세요?", "넵. 자리째 이동 중입니다.", "우리 팀에서 둘을 합치면?")
        label(draw, (360, 234), prompt[index], 47, "mm")
        if index < 2:
            sprite(image, "snail", (65, 304, 590, 590), OFFICE)
            label(draw, (360, 984), "달팽이 사원", 35, "mm")
        else:
            for key, x, y in zip(animals, (38, 263, 488, 150, 375), (325, 325, 325, 630, 630)):
                sprite(image, key, (x, y, 194, 195), OFFICE)
                label(draw, (x + 97, y + 219), copy[key]["name"], 28, "mm")
            label(draw, (360, 1004), "우리 팀을 닮은 두 사원을 골라줘.", 36, "mm")
        return image

    make_story(office_frame, OFFICE / "office-story.mp4")


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--office", action="store_true")
    parser.add_argument("--survey", action="store_true")
    args = parser.parse_args()
    if args.survey:
        make_survey_media()
    elif args.office:
        make_office_media()
    else:
        make_card()
        make_story()
