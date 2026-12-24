"""Adult hm08 characters. The axes below change the actual mesh before fitting clothes."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Profile:
    role: str
    hair: str
    hair_dye: tuple
    brow: int
    iris: str
    outfit: str
    shoes: int
    skin: tuple
    maturity: float
    smile: float
    build: float
    face: dict


CAST = {
    'female': Profile('female', 'bob01', (.86, .87, .98), 3, 'brown',
                      'female_casualsuit01', 5, (.86, .68, .62), 0, .47, .98,
                      {'head-oval': .50, 'chin-width-decr': .25, 'eye-scale-incr': .22,
                       'cheek-volume-incr': .32, 'mouth-upperlip-volume-incr': .26}),
    'male': Profile('male', 'short01', (.83, .81, .86), 8, 'brownlight',
                    'male_casualsuit06', 1, (.72, .56, .46), .08, .25, 1.04,
                    {'head-square': .50, 'chin-width-incr': .3, 'nose-scale-depth-incr': .33,
                     'eye-corner2-up': .28, 'mouth-scale-horiz-incr': .22}),
    'mai': Profile('female', 'bob02', (.43, .415, .41), 1, 'brownlight',
                   'female_elegantsuit01', 4, (.75, .59, .51), .51, .26, 1.07,
                   {'head-round': .67, 'cheek-volume-incr': .57, 'chin-height-decr': .24,
                    'eye-bag-incr': .31, 'nose-point-width-incr': .21, 'mouth-scale-vert-decr': .23}),
    'an': Profile('male', 'short02', (1.19, 1.18, 1.15), 9, 'brown',
                  'male_casualsuit01', 2, (.66, .47, .37), .58, .38, 1.09,
                  {'head-rectangular': .66, 'cheek-bones-incr': .5, 'chin-height-incr': .26,
                   'eye-bag-incr': .38, 'nose-scale-vert-incr': .3, 'mouth-scale-horiz-decr': .2}),
    'linh': Profile('female', 'ponytail01', (.78, .82, .89), 5, 'brown',
                    'female_casualsuit02', 6, (.74, .54, .48), .04, .32, .94,
                    {'head-diamond': .58, 'cheek-bones-incr': .42, 'chin-triangle': .24,
                     'nose-scale-horiz-decr': .22, 'eye-corner2-up': .31, 'mouth-scale-horiz-incr': .36}),
    'minh': Profile('male', 'short04', (.87, .87, .9), 12, 'brown',
                    'male_elegantsuit01', 4, (.84, .67, .62), .29, .17, .93,
                    {'head-oval': .53, 'cheek-volume-decr': .34, 'chin-prominent-incr': .34,
                     'eye-scale-incr': .21, 'mouth-lowerlip-height-incr': .33, 'nose-point-up': .24}),
    'vy': Profile('female', 'braid01', (1.3, 1.19, 1.15), 10, 'brownlight',
                  'male_casualsuit03', 1, (.81, .63, .54), .16, .52, 1.02,
                  {'head-invertedtriangular': .52, 'chin-width-decr': .42, 'cheek-bones-incr': .23,
                   'eye-corner2-down': .21, 'mouth-cupidsbow-incr': .41, 'nose-scale-depth-incr': .34}),
    'khoa': Profile('male', 'afro01', (1.28, 1.12, 1.03), 2, 'brownlight',
                    'male_casualsuit05', 3, (.59, .41, .32), .14, .48, 1.0,
                    {'head-round': .57, 'cheek-volume-incr': .5, 'eye-scale-incr': .27,
                     'nose-nostrils-width-incr': .33, 'mouth-scale-vert-incr': .26, 'chin-height-decr': .31}),
    'thu': Profile('female', 'long01', (1.43, 1.2, 1.08), 11, 'brown',
                   'male_casualsuit02', 2, (.67, .49, .42), .35, .18, 1.05,
                   {'head-triangular': .56, 'cheek-volume-decr': .27, 'chin-height-incr': .33,
                    'eye-scale-decr': .16, 'nose-point-down': .21, 'mouth-lowerlip-volume-incr': .26}),
    'cashier': Profile('cashier', 'ponytail01', (.93, .95, .99), 4, 'brown',
                       'male_worksuit01', 5, (.82, .66, .59), .05, .52, 1,
                       {'head-oval': .14, 'eye-scale-incr': .17, 'mouth-scale-horiz-incr': .12})
}
