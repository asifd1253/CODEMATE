import { useRef, useState } from "react";
import { CodeXml, Expand, X } from "lucide-react";
import { useSelector } from "react-redux";
import "../styles/UserCard.css";

function Portrait({ src, name, initials }) {
  const [failed, setFailed] = useState(false);
  const dialog = useRef(null);
  return (
    <div className="profile-portrait relative grid place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950">
      {src && !failed ? (
        <>
          <img
            draggable={false}
            src={src}
            alt={name}
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-[center_30%]"
          />
          <button
            type="button"
            aria-label="View full photo"
            onClick={() => dialog.current.showModal()}
            className="btn btn-circle absolute bottom-4 right-4 border-0 bg-black/50 text-white backdrop-blur-sm hover:bg-black/75"
          >
            <Expand size={18} />
          </button>
          <dialog ref={dialog} aria-label={name + "’s photo"} className="modal">
            <img
              src={src}
              alt={name}
              className="max-h-[85svh] max-w-[90vw] rounded-2xl object-contain"
            />
            <form method="dialog" className="modal-backdrop">
              <button aria-label="Close photo" />
            </form>
            <button
              type="button"
              aria-label="Close"
              className="btn btn-circle absolute right-4 top-4"
              onClick={() => dialog.current.close()}
            >
              <X size={20} />
            </button>
          </dialog>
        </>
      ) : (
        <span
          aria-hidden="true"
          className="grid size-36 place-items-center rounded-full bg-white/10 text-5xl font-semibold uppercase tracking-tight text-amber-300 ring-1 ring-white/20"
        >
          {initials}
        </span>
      )}
    </div>
  );
}

const UserCard = ({ user, inFeed = false }) => {
  const mySkills = useSelector((state) => state.user?.skills);
  const [fullBio, setFullBio] = useState(false);
  const [allSkills, setAllSkills] = useState(false);
  const { firstName, lastName, photoUrl, age, gender } = user;
  const name = [firstName, lastName].filter(Boolean).join(" ") || "Developer";
  const initials = (firstName?.[0] || "") + (lastName?.[0] || "");
  const about = user.about?.trim();
  const skills = [
    ...new Set(
      (user.skills ?? []).map((skill) => skill.trim()).filter(Boolean),
    ),
  ];
  const mine = new Set(
    inFeed ? mySkills?.map((skill) => skill.trim().toLowerCase()) : [],
  );
  const shared = skills.filter((skill) => mine.has(skill.toLowerCase()));
  const ordered = [
    ...shared,
    ...skills.filter((skill) => !mine.has(skill.toLowerCase())),
  ];

  return (
    <article
      className={`profile-card mx-auto max-w-4xl rounded-3xl border border-base-300 bg-base-100 shadow-xl shadow-black/5 ${inFeed ? "" : "my-8"}`}
    >
      <div className="profile-content">
        <Portrait
          key={photoUrl}
          src={photoUrl}
          name={name}
          initials={initials}
        />
        <div className="profile-details flex min-w-0 flex-col gap-6 [overflow-wrap:anywhere]">
          <header>
            <h2
              aria-live="polite"
              className="text-3xl font-bold tracking-tight"
            >
              {name}
            </h2>
            {(age || gender) && (
              <p className="mt-1.5 text-sm text-base-content/70">
                {age && `${age} years old`}
                {age && gender && " · "}
                <span className="capitalize">{gender}</span>
              </p>
            )}
          </header>
          {about && (
            <div>
              <h3 className="mb-2 text-sm font-semibold">About</h3>
              <p className="whitespace-pre-line leading-7 text-base-content/80">
                {about.length > 210 && !fullBio
                  ? about.slice(0, 210).trimEnd() + "…"
                  : about}
              </p>
              {about.length > 210 && (
                <button
                  type="button"
                  className="mt-1 text-sm font-semibold hover:underline"
                  aria-expanded={fullBio}
                  onClick={() => setFullBio(!fullBio)}
                >
                  {fullBio ? "Show less" : "Read more"}
                </button>
              )}
            </div>
          )}
          {skills.length > 0 && (
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <CodeXml size={18} aria-hidden="true" />
                <h3 className="font-semibold">Skills</h3>
                {shared.length > 0 && (
                  <span className="text-base-content/70">
                    · {shared.length} in common
                  </span>
                )}
              </div>
              <ul className="flex flex-wrap gap-2">
                {(allSkills ? ordered : ordered.slice(0, 8)).map(
                  (skill, index) => (
                    <li
                      key={skill}
                      className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${index < shared.length ? "border-amber-500/50 bg-amber-400/15" : "border-base-300 bg-base-200/70"}`}
                    >
                      {index < shared.length && (
                        <span className="sr-only">Shared skill </span>
                      )}
                      {skill}
                    </li>
                  ),
                )}
                {skills.length > 8 && (
                  <li>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-expanded={allSkills}
                      onClick={() => setAllSkills(!allSkills)}
                    >
                      {allSkills ? "Show fewer" : `+${skills.length - 8} more`}
                    </button>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default UserCard;
