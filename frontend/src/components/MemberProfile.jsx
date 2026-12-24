import { useState } from "react";

export default function MemberProfile({ user, children }) {
  const { firstName, lastName, age, gender, about, photoUrl, skills } = user;
  const [failedPhoto, setFailedPhoto] = useState(null);
  const tags = [...new Set((skills ?? []).filter(Boolean))];
  const details = [age && `${age} years old`, gender].filter(Boolean);

  return (
    <div className="member-profile">
      <div className="member-avatar" aria-hidden="true">
        {photoUrl && photoUrl !== failedPhoto ? (
          <img
            src={photoUrl}
            alt=""
            loading="lazy"
            onError={() => setFailedPhoto(photoUrl)}
          />
        ) : (
          <span>
            {firstName?.[0]}
            {lastName?.[0]}
          </span>
        )}
      </div>
      <div className="member-identity">
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-tight">
            {firstName} {lastName}
          </h2>
          {details.length > 0 && (
            <p className="mt-1 text-sm capitalize text-base-content/75">
              {details.join(" · ")}
            </p>
          )}
        </div>
        {children}
      </div>
      {(about || tags.length > 0) && (
        <div className="member-details">
          {about && (
            <p className="text-sm leading-6 text-base-content/85">{about}</p>
          )}
          {tags.length > 0 && (
            <ul aria-label="Skills" className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <li className="member-skill" key={tag}>
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
