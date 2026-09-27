"use client";
import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Trophy,
} from "lucide-react";
import type { PublicExercise } from "@/lib/types";

type Module = {
  id: string;
  title: string;
  description: string;
  exercises: PublicExercise[];
  checkpoint: PublicExercise;
  prerequisites: string[];
};
export default function ProgressivePath({
  modules,
  completed,
  next,
  practice,
  start,
}: {
  modules: Module[];
  completed: string[];
  next?: PublicExercise;
  practice: boolean;
  start: (exercise: PublicExercise) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [browseAll, setBrowseAll] = useState(false);
  const [showAllExercises, setShowAllExercises] = useState(false);
  const focusId =
    selectedId === null ? next?.moduleId || modules[0]?.id : selectedId;
  const focus = modules.find((module) => module.id === focusId);
  const visibleModules = browseAll ? modules : focus ? [focus] : [];
  return (
    <section className="page progressive-path">
      <p className="eyebrow">
        {practice ? "PRACTICE WITH PURPOSE" : "YOUR KNOWLEDGE, CONNECTED"}
      </p>
      <h1>
        {practice
          ? "One useful challenge at a time."
          : "A path from curious to capable."}
      </h1>
      <p className="subtitle">
        Follow your next step. Open the map whenever you want to explore
        further.
      </p>
      {next && (
        <section className="path-focus card">
          <div>
            <span className="eyebrow">RECOMMENDED NEXT</span>
            <h2>{next.title}</h2>
            <p>{next.prompt}</p>
          </div>
          <button className="button dark" onClick={() => start(next)}>
            Start this challenge <ArrowRight size={17} />
          </button>
        </section>
      )}
      <div className="section-heading path-heading">
        <div>
          <h2>{browseAll ? "Explore the modules" : "Your current module"}</h2>
          <p>
            {browseAll
              ? "Open a module to see its activities."
              : "The next few activities are ready when you are."}
          </p>
        </div>
        {modules.length > 1 && (
          <button
            className="text-button"
            aria-expanded={browseAll}
            onClick={() => {
              setBrowseAll(!browseAll);
              setSelectedId(null);
              setShowAllExercises(false);
            }}
          >
            {browseAll ? "Show my focus" : `Browse all ${modules.length} modules`}{" "}
            <ChevronDown size={16} />
          </button>
        )}
      </div>
      {visibleModules.map((module) => {
        const index = modules.findIndex((m) => m.id === module.id);
        const done = module.exercises.filter((exercise) =>
          completed.includes(exercise.id),
        ).length;
        const expanded = module.id === focusId;
        const following = module.exercises.filter(
          (exercise) =>
            !completed.includes(exercise.id) && exercise.id !== next?.id,
        );
        const shown = showAllExercises
          ? module.exercises
          : following.slice(0, next?.moduleId === module.id ? 2 : 3);
        return (
          <section className="path-module progressive-module" key={module.id}>
            <button
              className="path-module-toggle"
              aria-expanded={expanded}
              onClick={() => {
                setSelectedId(expanded && browseAll ? "" : module.id);
                setShowAllExercises(false);
              }}
            >
              <span className="module-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="path-module-copy">
                <span className="eyebrow">
                  MODULE {index + 1} · {done}/10 ACTIVITIES COMPLETE
                </span>
                <strong>{module.title}</strong>
                <small>{module.description}</small>
              </span>
              <span className="path-module-meter">
                <span style={{ width: `${done * 10}%` }} />
              </span>
              <ChevronDown
                className={expanded ? "chevron-open" : ""}
                size={20}
              />
            </button>
            {expanded && (
              <div className="path-module-body">
                <p className="help">
                  {showAllExercises
                    ? "All activities"
                    : next?.moduleId === module.id
                      ? "After your recommended challenge"
                      : "Up next in this module"}
                </p>
                {shown.length > 0 && (
                  <div className="exercise-grid">
                    {shown.map((exercise) => {
                      const j = module.exercises.findIndex(
                        (item) => item.id === exercise.id,
                      );
                      return (
                        <button
                          className="exercise-card"
                          key={exercise.id}
                          onClick={() => start(exercise)}
                        >
                          <span
                            className={
                              "exercise-icon " +
                              (completed.includes(exercise.id)
                                ? "complete"
                                : "")
                            }
                          >
                            {completed.includes(exercise.id) ? (
                              <Check size={18} />
                            ) : exercise.kind === "code" ? (
                              <Code2 size={18} />
                            ) : (
                              <BookOpen size={18} />
                            )}
                          </span>
                          <small>
                            {String(j + 1).padStart(2, "0")} /{" "}
                            {exercise.kind === "explain"
                              ? "REFLECT"
                              : exercise.language === "ckb"
                                ? "CKB-VM"
                                : exercise.kind.toUpperCase()}
                          </small>
                          <h3>{exercise.title}</h3>
                          <span>
                            {completed.includes(exercise.id)
                              ? "Completed"
                              : exercise.kind === "code"
                                ? "30 XP"
                                : exercise.kind === "quiz"
                                  ? "10 XP"
                                  : "Build understanding"}{" "}
                            <ArrowUpRight size={15} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {module.exercises.length > 3 && (
                  <button
                    className="text-button path-reveal"
                    aria-expanded={showAllExercises}
                    onClick={() => setShowAllExercises(!showAllExercises)}
                  >
                    {showAllExercises
                      ? "Show fewer activities"
                      : `Show all ${module.exercises.length} activities`}{" "}
                    <ChevronDown size={16} />
                  </button>
                )}
                <button
                  className="checkpoint"
                  onClick={() => start(module.checkpoint)}
                >
                  <Trophy size={19} />
                  <span>
                    {done === module.exercises.length
                      ? "Ready to test yourself?"
                      : "Already know this module?"}{" "}
                    <b>{module.checkpoint.title}</b>
                  </span>
                  <span>
                    Open checkpoint <ArrowRight size={16} />
                  </span>
                </button>
              </div>
            )}
          </section>
        );
      })}
    </section>
  );
}
