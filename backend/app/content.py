"""Hand-written reframes and echo fragments.

Nothing here is generated: the app has no AI integration. Reframes are chosen by
mood only, and the journal text never leaves the browser.
"""

import random

REFRAMES = [
    "You showed up today. That's enough.",
    "The weight you carried here was real. So is the courage it took to set it down.",
    "Naming something difficult is the first act of healing. You just did that.",
    "Some things don't need to be solved. They just need to be released.",
    "You are not the heaviest thing you feel right now.",
    "The fact that you wrote it means part of you is already ready to let it go.",
    "Carrying less is not weakness. It is how you go further.",
    "You gave your pain somewhere to be. That is a quiet form of courage.",
    "What you released was real. So is the space it left behind.",
    "You are allowed to put things down. Even the things that feel permanent.",
    "Something in you knew this needed to come out. Trust that part of you.",
    "The words are gone. The relief is the part that stays.",
    "You didn't look away today. That takes more strength than most people know.",
]

MOOD_REFRAMES = {
    "Heavy": [
        "The heaviest things are the ones we stop naming. You named yours today.",
        "You carried that weight all the way here. You don't have to carry it back.",
        "Heavy doesn't mean permanent. You just made it a little lighter.",
    ],
    "Sharp": [
        "The edge you feel is real. So is your ability to survive it.",
        "You brought the sharpness here instead of turning it inward. That is wisdom.",
        "The tension needed somewhere to go. You gave it one.",
    ],
    "Noisy": [
        "The noise was loud enough to bring you here. The quiet after release is yours.",
        "You gave the chaos a shape. That is how it loses its power over you.",
        "You turned the noise into words. Words can be released. Noise cannot.",
    ],
    "Empty": [
        "Empty isn't broken. Sometimes it's what comes after carrying too much for too long.",
        "You showed up even when you felt hollow. That quiet act of presence is not small.",
        "Numbness is the mind protecting itself. You are safe to feel again whenever you're ready.",
    ],
}

ECHOES = [
    "something heavy left the body today",
    "the words finally found somewhere to go",
    "what was held is now released",
    "the weight had a name after all",
    "silence where the noise used to be",
    "letting go looks different every time",
    "the heart put something down today",
    "the unnamed thing finally got words",
    "carried long enough, now set free",
    "some things only shrink when spoken",
    "the chest a little lighter now",
    "the mind exhaled what it held",
    "the page held what the heart could not",
    "put down what was never mine to carry",
    "the storm passed through instead of staying",
    "something true was finally allowed to leave",
]


def pick_reframe(mood: str | None) -> str:
    pool = MOOD_REFRAMES.get(mood or "", [])
    if pool and random.random() < 0.65:
        return random.choice(pool)
    return random.choice(REFRAMES)


def pick_echo() -> str:
    return random.choice(ECHOES)
