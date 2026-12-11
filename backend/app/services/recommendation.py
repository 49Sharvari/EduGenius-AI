
def generate_recommendations(topics):
    recommendations = []

    for topic in topics:
        mastery = float(topic["mastery_probability"])

        if mastery < 0.50:
            action = "Revise this topic"
            reason = "Your current mastery is low. Review the lesson first."

        elif mastery < 0.80:
            action = "Practice more questions"
            reason = "You understand the basics. More practice will help."

        else:
            action = "Try an advanced challenge"
            reason = "You have demonstrated strong understanding."

        recommendations.append({
            "topic_id": topic["topic_id"],
            "topic_name": topic["topic_name"],
            "subject_name": topic["subject_name"],
            "mastery_probability": round(mastery, 4),
            "questions_attempted": topic["questions_attempted"],
            "action": action,
            "reason": reason
        })

    return recommendations
