import Link from "next/link";
import { curriculum } from "@/lib/curriculum";

export default function CoursePage() {
  return (
    <main className="course-page">
      <header className="course-topbar">
        <Link href="/" className="course-brand">CKBuilder<span>.</span></Link>
        <Link href="/" className="button outlined">Open learning space</Link>
      </header>
      <section className="course-hero">
        <div>
          <p className="eyebrow">FREE CKB BUILDER PATH · START WITHOUT A WALLET</p>
          <h1>Understand cells.<br />Build something real.</h1>
          <p>
            Learn CKB by predicting transactions, fixing code, explaining scripts,
            and building a counter. Your starting point adapts after a short diagnostic.
          </p>
          <div className="course-hero-actions">
            <Link href="/?exercise=m1-1" className="button dark">Preview the first lesson →</Link>
            <Link href="/" className="button outlined">Open your learning space</Link>
          </div>
          <p className="course-quiet">Explore first. Connect a CKB wallet only when you want to save progress.</p>
        </div>
        <div className="course-outcome card">
          <span className="eyebrow">WHAT YOU WILL HAVE BUILT</span>
          <h2>A counter on a local CKB development chain.</h2>
          <p>Write and test CKB code, explain the state transition, then commit a counter update on devnet.</p>
          <div><b>06</b><span>connected modules</span></div>
          <div><b>60</b><span>authored exercises</span></div>
          <div><b>01</b><span>shareable project after verified completion</span></div>
        </div>
      </section>
      <section className="course-arc">
        <div className="section-heading"><div><p className="eyebrow">THE LEARNING ARC</p><h2>From first cell to working application</h2></div></div>
        <div className="course-module-grid">
          {curriculum.map((module, index) => (
            <article className="card course-module" key={module.id}>
              <span className="eyebrow">MODULE {String(index + 1).padStart(2, "0")}</span>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
              <span>{module.exercises.length} exercises + checkpoint</span>
            </article>
          ))}
        </div>
      </section>
      <section className="course-method card">
        <p className="eyebrow">HOW IT WORKS</p>
        <div><strong>01 · Find your starting point</strong><p>A short diagnostic lets experienced builders skip familiar concepts.</p></div>
        <div><strong>02 · Practice with feedback</strong><p>Run code in your browser. Verified submissions and later review build evidence of mastery.</p></div>
        <div><strong>03 · Show your work</strong><p>Finish the counter project and choose whether to publish your explanation, code snapshot, and clearly labeled devnet receipt.</p></div>
      </section>
      <footer className="course-footer"><Link href="/?exercise=m1-1">Try the first lesson →</Link><span>CKBuilder · Learn by building on CKB</span></footer>
    </main>
  );
}
