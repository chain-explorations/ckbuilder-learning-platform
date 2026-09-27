"use client";
import { ArrowRight, BookOpen, ExternalLink, Play, Video } from "lucide-react";
import { useState } from "react";

export const featured = {
  id: "3Gl8hNzfigo",
  title: "Intro to Nervos CKB",
  creator: "Nervos Network",
  duration: "Official overview",
  description:
    "A first look at Nervos CKB and the ideas behind its base layer. Start here, then head back to the lesson and put the model into practice.",
  topics: ["Cells & capacity", "Transactions"],
};

type Props = {
  topic: string;
  topics: string[];
  onTopic: (topic: string) => void;
  onPractice: () => void;
};

export default function VideoLibrary({
  topic,
  topics,
  onTopic,
  onPractice,
}: Props) {
  const [playing, setPlaying] = useState(false);
  const hasVideo = topic === "All topics" || featured.topics.includes(topic);

  return (
    <section className="page video-page">
      <div className="video-heading">
        <div>
          <p className="eyebrow">WATCH A LITTLE · BUILD A LOT</p>
          <h1>See the idea come to life.</h1>
          <p className="subtitle">
            Short, topic-linked videos alongside the lessons and practice.
          </p>
        </div>
        <span className="pill">
          <Video size={15} /> Topic library
        </span>
      </div>

      <div className="video-topic-bar" aria-label="Filter videos by topic">
        {topics.map((item) => (
          <button
            key={item}
            className={topic === item ? "video-topic active" : "video-topic"}
            aria-pressed={topic === item}
            onClick={() => {
              onTopic(item);
              setPlaying(false);
            }}
          >
            {item}
          </button>
        ))}
      </div>

      {hasVideo ? (
        <>
          <div className="video-feature">
            <div className="video-frame">
              {playing ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${featured.id}?autoplay=1&rel=0`}
                  title={featured.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              ) : (
                <button
                  className="video-cover"
                  onClick={() => setPlaying(true)}
                  aria-label={`Play ${featured.title}`}
                >
                  <span className="video-art" aria-hidden="true">
                    <span className="video-art-label">
                      CKB · THE CELL MODEL
                    </span>
                    <span className="video-art-title">
                      Ownership
                      <br />
                      becomes
                      <br />
                      <i>possibility.</i>
                    </span>
                    <span className="video-art-cell">
                      <small>LIVE CELL</small>
                      <b>61 CKB</b>
                      <span>capacity · data</span>
                    </span>
                    <span className="video-art-orbit orbit-one" />
                    <span className="video-art-orbit orbit-two" />
                  </span>
                  <span className="video-play">
                    <Play size={23} fill="currentColor" />
                  </span>
                  <span className="video-cover-label">
                    FEATURED · CKB FOUNDATIONS
                  </span>
                </button>
              )}
            </div>
            <div className="video-feature-copy">
              <span className="video-source">
                <span /> CURATED FOR THIS PATH
              </span>
              <p className="eyebrow">
                {topic === "All topics" ? "START HERE" : topic.toUpperCase()}
              </p>
              <h2>{featured.title}</h2>
              <p className="video-creator">
                {featured.creator} <span>·</span> {featured.duration}
              </p>
              <p className="video-description">{featured.description}</p>
              <div className="video-tags">
                {featured.topics.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              <button className="button dark" onClick={() => setPlaying(true)}>
                <Play size={15} fill="currentColor" /> Watch in CKBuilder
              </button>
              <p className="video-note">
                Opens the original video here. Captions are available in the
                player when provided by its publisher.
              </p>
            </div>
          </div>

          <div className="video-followup">
            <div>
              <span className="eyebrow">MAKE IT STICK</span>
              <h2>Ready to try it yourself?</h2>
              <p>
                Move from watching to a small challenge, with the concepts still
                fresh.
              </p>
            </div>
            <button className="button outlined" onClick={onPractice}>
              Go to practice <ArrowRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <div className="video-empty">
          <span className="video-empty-icon">
            <BookOpen size={22} />
          </span>
          <p className="eyebrow">{topic.toUpperCase()}</p>
          <h2>This topic’s video shelf is taking shape.</h2>
          <p>
            We’re keeping the library curated. For now, jump into the lesson or
            browse the official CKB resources.
          </p>
          <div className="video-empty-actions">
            <button className="button dark" onClick={onPractice}>
              Explore the lessons <ArrowRight size={16} />
            </button>
            <a
              className="button outlined"
              href="https://www.youtube.com/@NervosNetwork/videos"
              target="_blank"
              rel="noreferrer"
            >
              Browse Nervos videos <ExternalLink size={15} />
            </a>
          </div>
          <button className="text-button" onClick={() => onTopic("All topics")}>
            Back to all topics
          </button>
        </div>
      )}
    </section>
  );
}
