
def update_mastery(old_mastery: float, is_correct: bool) -> float:
    """
    Simplified Bayesian Knowledge Tracing update.

    Illustrative parameters:
    P(learn) = 0.15
    P(guess) = 0.20
    P(slip) = 0.10
    """

    p_learn = 0.15
    p_guess = 0.20
    p_slip = 0.10

    if is_correct:
        numerator = old_mastery * (1 - p_slip)
        denominator = numerator + (1 - old_mastery) * p_guess
    else:
        numerator = old_mastery * p_slip
        denominator = numerator + (1 - old_mastery) * (1 - p_guess)

    if denominator == 0:
        return old_mastery

    posterior = numerator / denominator

    updated_mastery = posterior + (
        (1 - posterior) * p_learn
    )

    return round(updated_mastery, 4)


def get_mastery_level(probability: float) -> str:
    if probability >= 0.80:
        return "Advanced"
    elif probability >= 0.50:
        return "Intermediate"
    return "Beginner"
