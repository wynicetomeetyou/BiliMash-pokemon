"""Build the original graphics, specimens and audio shipped with 棱镜生物志."""

from array import array
from math import cos, exp, pi, sin
from pathlib import Path
import random
import sys
import wave

from PIL import Image, ImageDraw

from prism_geometry import SPECIMENS, glb, portrait, rgb


ROOT = Path(__file__).resolve().parent.parent / 'extension'
ART = ROOT / 'assets'
INK = '#172744'
PAPER = '#faf8ef'
PIGMENTS = {'jade': '#79e6cc', 'violet': '#beafea', 'amber': '#ffd286', 'coral': '#ffaeaa', 'ice': '#b5e7fb'}


def canvas():
    image = Image.new('RGBA', (256, 256))
    return image, ImageDraw.Draw(image)


def save(image, target, dimensions=(128, 128)):
    image.resize(dimensions, Image.Resampling.LANCZOS).save(target, optimize=True)


def kite(draw, x, y, size, color, secondary=PAPER):
    draw.polygon([(x, y-size), (x+size*.55, y), (x, y+size), (x-size*.55, y)], fill=color)
    draw.polygon([(x, y-size), (x, y+size), (x-size*.55, y)], fill=secondary)


def mark(target, size, background):
    image, draw = canvas()
    if background:
        draw.rounded_rectangle((12, 12, 244, 244), radius=58, fill=INK, outline='#435775', width=7)
    for x, y, width, colour, edge in [(85, 133, 58, '#39b198', '#a4ebce'), (129, 111, 84, '#69b7d2', '#e9f5f2'),
                                       (176, 140, 49, '#8f7cc9', '#d5c5ef')]:
        kite(draw, x, y, width, colour, edge)
    draw.line([(76, 197), (128, 218), (185, 192)], fill='#e5be84', width=5)
    save(image, target, (size, size))


def capsule(target, light, dark):
    image, draw = canvas()
    shell = [(92, 30), (166, 30), (200, 68), (200, 179), (163, 220), (91, 220), (52, 179), (52, 72)]
    draw.polygon([(x, y+9) for x, y in shell], fill='#182d5c55')
    draw.polygon(shell, fill=INK)
    draw.polygon([(99, 41), (161, 41), (185, 77), (185, 172), (158, 207), (97, 207), (68, 172), (68, 77)], fill=dark)
    draw.polygon([(100, 50), (156, 50), (172, 77), (172, 139), (146, 173), (111, 173), (85, 139), (85, 77)], fill=light)
    draw.polygon([(104, 66), (152, 66), (159, 90), (139, 144), (116, 146), (94, 97)], fill=PAPER)
    kite(draw, 128, 109, 33, light, dark)
    draw.line([(105, 190), (151, 190)], '#fbf5ce', width=7)
    save(image, target)


def effects():
    colors = {
        'fx-ready/anger': 'coral', 'fx-ready/impact': 'amber', 'fx-ready/magenta_heart': 'coral',
        'fx-ready/rocks': 'violet', 'fx-ready/shadow_ball': 'violet', 'fx-ready/water_impact': 'ice',
        'journey/badge': 'amber', 'journey/electricity': 'ice', 'journey/leaf': 'jade', 'journey/sleep': 'violet',
        'sprites/nutrient': 'jade', 'sprites/potion': 'jade',
    }
    for relative, pigment in colors.items():
        image, draw = canvas()
        color = PIGMENTS[pigment]
        if relative.endswith('badge'):
            draw.regular_polygon((128, 120, 93), 6, rotation=30, fill=INK, outline=color, width=7)
            draw.line([(99, 177), (110, 231), (128, 210), (150, 231), (158, 178)], color, 7)
            kite(draw, 128, 112, 58, color)
        elif relative.endswith('potion'):
            draw.rounded_rectangle((57, 80, 199, 219), radius=38, fill=INK)
            draw.rounded_rectangle((72, 105, 184, 204), radius=26, fill=color)
            draw.rounded_rectangle((91, 46, 165, 94), radius=12, fill='#a7a0d9', outline=INK, width=6)
            draw.line([(108, 153), (148, 153)], INK, 10)
            draw.line([(128, 133), (128, 173)], INK, 10)
        elif relative.endswith('nutrient'):
            draw.rounded_rectangle((55, 79, 200, 184), radius=37, fill=INK)
            draw.rounded_rectangle((66, 92, 189, 169), radius=28, fill=color)
            for x in [97, 127, 157]:
                kite(draw, x, 131, 22, '#43aa9f')
        elif relative.endswith('rocks'):
            draw.regular_polygon((128, 132, 83), 5, rotation=18, fill=INK, outline=color, width=8)
            kite(draw, 128, 128, 53, color, '#eef0f3')
        elif relative.endswith('leaf'):
            for x, y, size in [(86, 156, 45), (145, 89, 55), (177, 148, 39)]:
                draw.arc((x-size, y-size, x+size, y+size), 15, 120, '#2d8b83', 6)
                kite(draw, x, y, size, color)
        elif relative.endswith('sleep'):
            draw.arc((62, 54, 169, 173), 65, 305, color, 17)
            kite(draw, 169, 92, 30, color)
            kite(draw, 201, 51, 14, color)
        elif relative.endswith('anger'):
            draw.line([(48, 169), (93, 94), (126, 140), (169, 57), (211, 116)], color, 21)
            kite(draw, 176, 176, 25, color)
        elif relative.endswith('electricity'):
            draw.line([(51, 158), (132, 71), (118, 135), (202, 96), (147, 202)], color, 16)
            kite(draw, 64, 180, 20, color)
        elif relative.endswith('magenta_heart'):
            for x, y, size in [(126, 131, 62), (65, 98, 23), (193, 91, 28)]:
                kite(draw, x, y, size, color)
        else:
            draw.ellipse((68, 68, 188, 188), fill=INK, outline=color, width=7)
            kite(draw, 128, 126, 63, color)
            for index in range(8):
                angle = index*pi/4
                distance = 102 if index%2 else 88
                x, y = 128+sin(angle)*distance, 128+cos(angle)*distance
                kite(draw, x, y, 13 if index%2 else 21, color)
        save(image, ART / (relative + '.png'))


def landscape():
    width, height = 960, 478
    image = Image.new('RGB', (width, height))
    draw = ImageDraw.Draw(image)
    top, floor = rgb('#171f43'), rgb('#3b726f')
    for y in range(height):
        t = y/(height-1)
        draw.line((0, y, width, y), fill=tuple(round(a+(b-a)*t) for a, b in zip(top, floor)))
    rng = random.Random(224)
    draw.ellipse((452, 32, 575, 155), outline='#abadaf', width=2)
    draw.ellipse((465, 45, 562, 142), fill='#d8be93')
    draw.ellipse((473, 52, 570, 145), fill='#2a3450')
    for _ in range(125):
        x, y = rng.randrange(width), rng.randrange(208)
        r = rng.choice([1, 1, 2, 3])
        draw.ellipse((x-r, y-r, x+r, y+r), fill=rng.choice(['#6f859b', '#7e828f', '#536b7c']))
    horizons = [('#2c3f59', 281, 97), ('#305368', 326, 83), ('#35605e', 363, 51), ('#254c55', 415, 39)]
    for color, base, variance in horizons:
        points = [(x, base-rng.randrange(variance)) for x in range(-24, width+88, 52)]
        draw.polygon([*points, (width, height), (0, height)], fill=color)
    ridge = [(0, 421), (126, 389), (267, 410), (465, 358), (579, 380), (721, 336), (860, 371), (960, 349)]
    for index, color in enumerate(['#518a88', '#5e9a94', '#7eac9b', '#8fada2']):
        yoff = index*11
        draw.line([(x, y+yoff) for x, y in ridge], color, width=2)
    for x, y, dims in [(162, 392, (.79, .92, .85)), (749, 361, (1, .56, .87)), (886, 429, (.67,.91,.48))]:
        for col, size, shift, color in zip(range(3), dims, [-57, 0, 59], ['#6aa6b3','#7dc0b6','#9b98b7']):
            h = 95*size
            a = 22*size
            left = x+shift-a
            right = x+shift+a
            draw.polygon([(left,y),(left,y-h*.61),(x+shift,y-h),(right,y-h*.55),(right,y)], fill=color)
            draw.polygon([(x+shift,y-h),(right,y-h*.55),(right,y),(x+shift,y)], fill='#48727f')
            draw.line([(left,y-h*.61),(x+shift,y-h),(right,y-h*.55)], '#d7eacb', width=2)
    image.save(ART / 'ui/prism-valley.png', optimize=True)


RATE = 22050


def add_note(samples, start, duration, pitch, gain, bright=.20, glide=0):
    offset = int(start*RATE)
    length = min(int(duration*RATE), len(samples)-offset)
    frequency = 440 * 2 ** ((pitch-69)/12)
    for i in range(length):
        seconds = i/RATE
        phase = 2*pi*frequency*(seconds+glide*seconds**2/(2*duration))
        envelope = min(1, seconds/.018, (duration-seconds)/.040) * exp(-2.1*seconds/duration)
        tone = sin(phase) + bright*sin(phase*2.001) + bright*.3*sin(phase*3.02)
        samples[offset+i] += tone*gain*envelope


def write_wav(path, samples):
    wave_data = array('h', (round(32767*min(.98, max(-.98, value))) for value in samples))
    if sys.byteorder != 'little':
        wave_data.byteswap()
    with wave.open(str(path), 'wb') as stream:
        stream.setparams((1, 2, RATE, len(samples), 'NONE', 'not compressed'))
        stream.writeframes(wave_data.tobytes())


def cue(name, notes, tick, gain=.54, glide=0):
    duration = tick*len(notes)+.075
    samples = [0.0] * int(RATE*duration)
    for index, pitch in enumerate(notes):
        add_note(samples, tick*index, tick+.063, pitch, gain, .25, glide)
    write_wav(ART / f'audio/{name}.wav', samples)


def music(name, roots, arpeggio, tempo):
    beat = 60/tempo
    samples = [0.0] * round(RATE*beat*4*len(roots))
    for measure, root in enumerate(roots):
        base = measure*4*beat
        add_note(samples, base, beat*3.9, root-12, .16, .06)
        add_note(samples, base+.07, beat*2.8, root+7, .075, .10)
        for index, semitone in enumerate(arpeggio):
            add_note(samples, base+index*.5*beat, beat*.64, root+semitone, .19 if index%2 == 0 else .135, .23)
        for index, semitone in enumerate([24, 22, 19]):
            add_note(samples, base+(2+index*.5)*beat, beat*.46, root+semitone, .065, .08)
    write_wav(ART / f'audio/{name}.wav', samples)


def main():
    for folder in ['models', 'portraits', 'sprites', 'fx-ready', 'journey', 'audio', 'ui']:
        (ART / folder).mkdir(parents=True, exist_ok=True)
    (ROOT / 'icons').mkdir(exist_ok=True)
    for size in [16, 32, 48, 128]:
        mark(ROOT / f'icons/prism-{size}.png', size, True)
    mark(ART / 'ui/prism-mark.png', 256, False)
    landscape()
    effects()
    for name, light, dark in [('field-capsule', '#79dac9', '#40777d'), ('lumen-capsule', '#beafea', '#705c9f'), ('spectrum-capsule', '#ffcd8f', '#a96953')]:
        capsule(ART / f'sprites/{name}.png', light, dark)
    for index, (identifier, parts) in enumerate(SPECIMENS.items()):
        glb(ART / f'models/{identifier}.glb', parts)
        portrait(ART / f'portraits/{identifier}.png', parts)
        pitches = [45+index*2, 48+index*2+(index%4), 47+index*2]
        cue(f'voice-{identifier}', pitches, .085, glide=[-.15,.08,-.22,.11][index%4])
    tracks = {
        'faint': ([54,51,46], .11, -.14), 'flee': ([73,71,76], .058, .34),
        'hit': ([54,44], .065, -.18), 'hit_strong': ([63,51,39], .052, -.33),
        'hit_weak': ([67,64], .061, -.09), 'item_fanfare': ([62,69,74,77], .11, .02),
        'capsule_bounce_1': ([59,52], .072, -.17), 'capsule_bounce_2': ([62,56], .060, -.12),
        'capsule_catch': ([57,64,66,73], .105, .0), 'capsule_move': ([68,72], .051, -.07),
        'capsule_rel': ([82,70,67], .052, -.2), 'capsule_throw': ([51,57,68], .045, .23),
        'restore': ([57,62,69,71], .104, .02),
    }
    for identifier, (pitches, duration, glide) in tracks.items():
        cue(identifier, pitches, duration, glide=glide)
    music('field', [50, 55, 53, 48, 50, 55, 58, 50], [0, 7, 14, 10, 17, 10, 14, 7], 94)
    music('encounter', [52, 48, 50, 46, 52, 50, 47, 52], [0, 12, 7, 12, 15, 7, 14, 5], 124)


if __name__ == '__main__':
    main()
