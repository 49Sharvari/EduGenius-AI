
import { useState } from "react";

import ProjectileSimulation from "./physics/ProjectileSimulation";
import NewtonSimulation from "./physics/NewtonSimulation";
import ElectricCircuitsSimulation from "./physics/ElectricCircuitsSimulation";
import GravitySimulation from "./physics/GravitySimulation";

import "./PhysicsLab.css";

function PhysicsLab({ onBack }) {
  const [activeExperiment, setActiveExperiment] = useState(null);

  const experiments = [
    {
      id: "projectile",
      title: "Projectile Motion",
      description:
        "Launch objects and explore how angle, velocity and gravity affect their path.",
      icon: "🎯",
      status: "AVAILABLE"
    },
    {
      id: "newton",
      title: "Newton's Laws",
      description:
        "Explore force, mass, acceleration and the three laws of motion.",
      icon: "🚀",
      status: "AVAILABLE"
    },
    {
      id: "circuits",
      title: "Electric Circuits",
      description:
        "Connect batteries, wires and bulbs to understand electricity.",
      icon: "💡",
      status: "AVAILABLE"
    },
    {
      id: "gravity",
      title: "Gravity Lab",
      description:
        "Experiment with gravitational acceleration, falling objects and different planets.",
      icon: "🌍",
      status: "AVAILABLE"
    }
  ];

  // Projectile Motion experiment
  if (activeExperiment === "projectile") {
    return (
      <div className="physics-lab-page">
        <button
          className="physics-back-button"
          onClick={() => setActiveExperiment(null)}
        >
          ← Back to Physics Laboratory
        </button>

        <ProjectileSimulation />
      </div>
    );
  }

  // Newton's Laws experiment
  if (activeExperiment === "newton") {
    return (
      <div className="physics-lab-page">
        <button
          className="physics-back-button"
          onClick={() => setActiveExperiment(null)}
        >
          ← Back to Physics Laboratory
        </button>

        <NewtonSimulation />
      </div>
    );
  }

  // Electric Circuits experiment
  if (activeExperiment === "circuits") {
    return (
      <div className="physics-lab-page">
        <button
          className="physics-back-button"
          onClick={() => setActiveExperiment(null)}
        >
          ← Back to Physics Laboratory
        </button>

        <ElectricCircuitsSimulation />
      </div>
    );
  }

  // Gravity Lab experiment
  if (activeExperiment === "gravity") {
    return (
      <div className="physics-lab-page">
        <button
          className="physics-back-button"
          onClick={() => setActiveExperiment(null)}
        >
          ← Back to Physics Laboratory
        </button>

        <GravitySimulation />
      </div>
    );
  }

  // Physics Laboratory experiment selection
  return (
    <div className="physics-lab-page">
      <button
        className="physics-back-button"
        onClick={onBack}
      >
        ← Back to Dashboard
      </button>

      <header className="physics-lab-heading">
        <p>EDUGENIUS INTERACTIVE SCIENCE</p>

        <h1>
          Physics <span>Laboratory</span>
        </h1>

        <div>
          Discover physics by experimenting, exploring and playing.
        </div>
      </header>

      <section className="physics-experiment-grid">
        {experiments.map((experiment) => (
          <article
            className="physics-experiment-card"
            key={experiment.id}
          >
            <div className="physics-experiment-top">
              <span>{experiment.icon}</span>
              <small>{experiment.status}</small>
            </div>

            <h2>{experiment.title}</h2>

            <p>{experiment.description}</p>

            <button
              disabled={experiment.status !== "AVAILABLE"}
              onClick={() => setActiveExperiment(experiment.id)}
            >
              {experiment.status === "AVAILABLE"
                ? "Start Experiment →"
                : "Coming Soon"}
            </button>
          </article>
        ))}
      </section>
    </div>
  );
}

export default PhysicsLab;
