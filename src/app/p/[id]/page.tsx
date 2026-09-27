import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { publicPortfolio } from "@/lib/portfolio";
import { z } from "zod";

export const dynamic = "force-dynamic";
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const project = await publicPortfolio(getStore().pool, id);
  if (!project) notFound();
  return (
    <main className="public-project-page">
      <header className="course-topbar">
        <Link href="/course" className="course-brand">CKBuilder<span>.</span></Link>
        <Link href="/course">Explore the CKB course →</Link>
      </header>
      <article className="public-project">
        <p className="eyebrow">BUILDER PROJECT · CKB COUNTER</p>
        <h1>{project.title}</h1>
        <p className="public-project-meta">{project.alias ? `By ${project.alias} · ` : ""}Published {new Date(project.published_at).toLocaleDateString("en-US", { dateStyle: "long" })}</p>
        <section className="card">
          <h2>How it works</h2>
          <p className="public-project-explanation">{project.explanation}</p>
        </section>
        <section className="card">
          <h2>Evidence</h2>
          <p>Independent pass of the capstone code checkpoint, version {project.exercise_version}, and a separately committed counter increment on CKBuilder’s local devnet.</p>
          <p className="help">The devnet receipt proves execution of CKBuilder’s reviewed counter contract. It does not prove deployment of the learner’s submitted checkpoint code. This is not a public testnet or mainnet credential.</p>
          <p><strong>Devnet transaction</strong></p>
          <code className="portfolio-hash">{project.receipt_hash}</code>
          {project.receipt_block && <p>Committed in local block {project.receipt_block}</p>}
        </section>
        <section className="card">
          <h2>Checkpoint source snapshot</h2>
          {Object.entries(project.files).map(([name, content]) => (
            <div className="public-project-file" key={name}>
              <h3>{name}</h3>
              <pre>{content}</pre>
            </div>
          ))}
        </section>
        <Link href="/course" className="button dark">Build your own CKB project →</Link>
      </article>
    </main>
  );
}
