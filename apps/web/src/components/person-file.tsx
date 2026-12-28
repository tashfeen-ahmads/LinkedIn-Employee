import type { ReactNode } from "react";
import type { FileLink, PersonFile } from "@/lib/person-research";

/**
 * What Nora read about one person, and what it did with it (rule 74).
 *
 * The specific things come first, because they are the answer to "why did it
 * write that"; the reading they came from is underneath. Every word here was
 * written by somebody else, so it is drawn as text and never as markup, and a
 * link is drawn only from an address `webHref` passed.
 */
export function PersonFileView({
  file,
  onCampaign = false,
}: {
  file: PersonFile;
  /** On a campaign's own card, which already shows the match, the note and what it was written from. */
  onCampaign?: boolean;
}) {
  const { writing, fit, company, site } = file;
  const showNote = !onCampaign && Boolean(writing?.note);
  const hasProfile = Boolean(file.about || file.roles.length || file.headline);
  return (
    <div className="rf-file">
      <div className="stack-1">
        <p className="small">{file.status}</p>
        {file.missing ? <p className="tiny subtle">{file.missing}</p> : null}
      </div>

      {file.hooks.length ? (
        <Part title="Specific things Nora picked out">
          <ul className="rf-items">
            {file.hooks.map((hook, index) => (
              <li key={index}>
                <p>{hook.text}</p>
                <blockquote className="quote small">“{hook.quote}”</blockquote>
                <p className="tiny subtle">
                  From: <Outside link={{ text: hook.source, href: hook.href }} />
                </p>
                <Marks item={hook} />
              </li>
            ))}
          </ul>
        </Part>
      ) : file.state === "done" || file.state === "partial" ? (
        <Part title="Specific things Nora picked out">
          <p className="small muted">None. Nora only lists something here when it can quote where it came from.</p>
        </Part>
      ) : null}

      {writing && (showNote || writing.firstMessage || writing.remarks.length) ? (
        <Part title={!onCampaign && writing.campaign ? `What Nora wrote, for ${writing.campaign}` : "What Nora wrote"}>
          {showNote ? (
            <div className="stack-1">
              <p className="tiny subtle">Connection note. {writing.noteBy}.</p>
              <blockquote className="quote small">{writing.note}</blockquote>
              {writing.writtenFrom.length ? (
                <p className="tiny subtle">Written from: {writing.writtenFrom.join(" · ")}</p>
              ) : null}
            </div>
          ) : null}
          {writing.firstMessage ? (
            <div className="stack-1">
              <p className="tiny subtle">First message, written after they accepted</p>
              <blockquote className="quote small">{writing.firstMessage}</blockquote>
            </div>
          ) : null}
          {writing.remarks.map((remark) => (
            <p key={remark} className="tiny subtle">
              {remark}
            </p>
          ))}
        </Part>
      ) : null}

      {hasProfile || file.posts.length || company || site ? (
        <div className="rf-read">
          {hasProfile ? (
            <Part title="Their role and About">
              {file.headline ? <p>{file.headline}</p> : null}
              {file.about ? <p className="small muted rf-about">{file.about}</p> : null}
              {file.roles.length ? (
                <ul className="bullets small muted">
                  {file.roles.map((role, index) => (
                    <li key={index}>{role}</li>
                  ))}
                </ul>
              ) : null}
            </Part>
          ) : null}
          {file.posts.length ? (
            <Part title="Recent posts">
              <ul className="rf-items">
                {file.posts.map((post, index) => (
                  <li key={index}>
                    <p className="small">{post.summary}</p>
                    {post.quote ? <blockquote className="quote small">“{post.quote}”</blockquote> : null}
                    {post.posted || post.href ? (
                      <p className="tiny subtle">
                        {post.posted}
                        {post.posted && post.href ? " · " : null}
                        {post.href ? <Outside link={{ text: "Open the post", href: post.href }} /> : null}
                      </p>
                    ) : null}
                    <Marks item={post} />
                  </li>
                ))}
              </ul>
            </Part>
          ) : null}
          {company || site ? (
            <Part title="Their company">
              {company ? (
                <div className="stack-1">
                  <p>{company.name}</p>
                  {company.facts ? <p className="tiny subtle">{company.facts}</p> : null}
                  {company.description ? <p className="small muted">{company.description}</p> : null}
                  {company.website && !site ? (
                    <p className="tiny subtle">
                      Website: <Outside link={company.website} />
                    </p>
                  ) : null}
                </div>
              ) : null}
              {site ? (
                <div className="stack-1">
                  <p className="tiny subtle">
                    What <Outside link={site.link} /> says
                  </p>
                  <p className="small muted">{site.summary}</p>
                </div>
              ) : null}
            </Part>
          ) : null}
        </div>
      ) : null}

      {!onCampaign && fit ? (
        <Part title={fit.strategy ? `Match ${fit.score} out of 100 for ${fit.strategy}` : `Match ${fit.score} out of 100`}>
          {fit.reasons.length ? (
            <ul className="bullets small muted">
              {fit.reasons.map((reason, index) => (
                <li key={index}>{reason}</li>
              ))}
            </ul>
          ) : (
            <p className="small muted">No reasons were recorded for this score.</p>
          )}
        </Part>
      ) : null}
    </div>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rf-part">
      <h3 className="rf-title">{title}</h3>
      {children}
    </section>
  );
}

function Marks({ item }: { item: { inNote: boolean; inFirstMessage: boolean } }) {
  if (!item.inNote && !item.inFirstMessage) return null;
  return (
    <p className="cluster">
      {item.inNote ? <span className="pill accent tiny">Used in the note</span> : null}
      {item.inFirstMessage ? <span className="pill accent tiny">Used in the first message</span> : null}
    </p>
  );
}

function Outside({ link }: { link: FileLink }) {
  if (!link.href) return <span>{link.text}</span>;
  return (
    <a href={link.href} target="_blank" rel="noreferrer noopener nofollow">
      {link.text}
    </a>
  );
}
