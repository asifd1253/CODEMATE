import { useEffect, useState } from "react";
import { Camera, Check, Eye, Save, Upload, UserRoundPen } from "lucide-react";
import "../styles/EditProfile.css";
import UserCard from "./UserCard";
import axios from "axios";
import { BASE_URL } from "../utils/constants";
import { useNavigate } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import { addUser } from "../app/userSlice";

const EditProfile = () => {
  const user = useSelector((store) => store.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState(user.firstName ?? "");
  const [lastName, setLastName] = useState(user.lastName ?? "");
  const [age, setAge] = useState(user.age ?? "");
  const [gender, setGender] = useState(user.gender ?? "");
  const [about, setAbout] = useState(user.about ?? "");
  const photoUrl = user.photoUrl;
  const [skillText, setSkillText] = useState(user.skills?.join(", ") ?? "");
  const skills = [
    ...new Set(
      skillText
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
    ),
  ];

  // Store the selected file without uploading it.
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // Selecting a file only stores it in state.
  const handlePhotoUrl = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 10 * 1024 * 1024 ||
      !file.size
    ) {
      e.target.value = "";
      setSelectedFile(null);
      setPreviewUrl("");
      setSuccess("");
      setError("Choose a JPG, PNG or WebP image up to 10 MB.");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
    setSuccess("");
  };

  const handleEdit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");
    if (!photoUrl && !selectedFile) {
      setError("Upload a profile photo to continue.");
      return;
    }
    const form = e.currentTarget;
    setIsSaving(true);
    try {
      const profile = {
        firstName,
        lastName,
        age: age === "" ? undefined : Number(age),
        gender: gender || undefined,
        about,
        skills,
      };
      let body = profile;
      if (selectedFile) {
        body = new FormData();
        body.append("profile", JSON.stringify(profile));
        body.append("photo", selectedFile);
      }
      const response = await axios.patch(BASE_URL + "/profile/edit", body, {
        withCredentials: true,
      });
      dispatch(addUser(response.data.apiResult));
      if (!photoUrl) {
        navigate("/feed", { replace: true });
        return;
      }
      form.elements.photo.value = "";
      setSelectedFile(null);
      setPreviewUrl("");
      setSkillText(skills.join(", "));
      setSuccess("Changes saved");
    } catch (error) {
      console.error("Error updating profile:", error);
      setError(
        error.response?.data?.message ||
          error.message ||
          "Failed to update profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const photo = previewUrl || photoUrl;
  const overLimit = skills.length > 50;

  return (
    <div className="profile-editor min-h-[calc(100svh-5rem)] bg-base-200/50 px-4 py-6 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Edit profile</h1>
            <p className="mt-1.5 text-sm text-base-content/75">
              {photoUrl
                ? "Update what other developers see in their feed."
                : "Add a profile photo to join the feed and start connecting."}
            </p>
          </div>
          <a
            href="#profile-preview"
            className="flex items-center gap-2 text-sm font-semibold lg:hidden"
          >
            <Eye size={16} /> View preview
          </a>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr] lg:gap-8">
          <form
            id="profile-form"
            onSubmit={handleEdit}
            onChangeCapture={() => {
              setSuccess("");
              setError("");
            }}
            className="editor-panel scroll-mt-24"
          >
            <h2 className="editor-heading">
              <UserRoundPen size={19} aria-hidden="true" /> Personal details
            </h2>
            <fieldset
              disabled={isSaving}
              className="grid min-w-0 grid-cols-2 gap-4 p-5 sm:gap-x-5 sm:gap-y-5 sm:p-7"
            >
              <label className="editor-field max-[420px]:col-span-2">
                First name
                <input
                  required
                  autoComplete="given-name"
                  value={firstName}
                  placeholder="First name"
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </label>
              <label className="editor-field max-[420px]:col-span-2">
                Last name
                <input
                  autoComplete="family-name"
                  value={lastName}
                  placeholder="Last name"
                  onChange={(e) => setLastName(e.target.value)}
                />
              </label>
              <label className="editor-field">
                Age
                <input
                  type="number"
                  min="18"
                  max="80"
                  placeholder="Age"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </label>
              <label className="editor-field">
                Gender
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="" disabled>
                    Select
                  </option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="others">Other</option>
                </select>
              </label>

              <div className="col-span-2 min-w-0">
                <label
                  htmlFor="profile-photo"
                  className="text-sm font-semibold"
                >
                  Profile photo
                  {!photoUrl && (
                    <span className="ml-2 text-xs font-medium text-base-content/70">
                      Required
                    </span>
                  )}
                </label>
                <label className="editor-upload mt-2" htmlFor="profile-photo">
                  <input
                    id="profile-photo"
                    name="photo"
                    type="file"
                    className="sr-only"
                    required={!photoUrl}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUrl}
                  />
                  {photo ? (
                    <img
                      src={photo}
                      alt=""
                      className="size-14 shrink-0 rounded-full object-cover object-[center_30%]"
                    />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-full bg-amber-400/15">
                      <Camera size={24} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      <Upload size={15} />{" "}
                      {photo ? "Change photo" : "Upload photo"}
                    </span>
                    <span className="mt-1 block text-xs text-base-content/70">
                      JPG, PNG or WebP · Up to 10 MB
                    </span>
                    {selectedFile && (
                      <span className="mt-1 block truncate text-xs">
                        {selectedFile.name}
                      </span>
                    )}
                  </span>
                </label>
              </div>

              <label className="editor-field col-span-2">
                About me
                <textarea
                  rows={3}
                  value={about}
                  placeholder="What do you build? What would you like to work on next?"
                  onChange={(e) => setAbout(e.target.value)}
                />
              </label>
              <label className="editor-field col-span-2">
                <span className="flex justify-between">
                  Skills{" "}
                  <span className="text-xs font-normal text-base-content/70">
                    {skills.length} / 50
                  </span>
                </span>
                <textarea
                  rows={2}
                  value={skillText}
                  placeholder="React, Node.js, MongoDB"
                  onChange={(e) => setSkillText(e.target.value)}
                />
                <span className="text-xs font-normal text-base-content/70">
                  Separate skills with commas.
                </span>
              </label>
            </fieldset>

            <div className="flex flex-wrap items-center justify-end gap-4 border-t border-base-content/10 px-5 py-4 sm:px-7">
              {(error || overLimit) && (
                <p role="alert" className="mr-auto text-sm text-error">
                  {overLimit ? "Choose up to 50 skills." : error}
                </p>
              )}
              {success && (
                <p
                  role="status"
                  className="mr-auto flex items-center gap-2 text-sm text-success"
                >
                  <Check size={16} />
                  {success}
                </p>
              )}
              <button
                type="submit"
                disabled={isSaving || !photo || overLimit}
                className="btn w-full border-0 bg-amber-400 px-6 text-slate-950 hover:bg-amber-300 sm:w-auto"
              >
                {isSaving ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : (
                  <Save size={17} />
                )}
                {isSaving
                  ? "Saving…"
                  : photoUrl
                    ? "Save changes"
                    : "Save and continue"}
              </button>
            </div>
          </form>

          <aside
            id="profile-preview"
            className="editor-panel scroll-mt-24 lg:sticky lg:top-24"
          >
            <h2 className="editor-heading">
              <Eye size={19} aria-hidden="true" /> Profile preview
              <span className="ml-auto flex items-center gap-2 text-xs font-medium text-base-content/75">
                <span className="size-2 rounded-full bg-emerald-500" />
                Live
              </span>
            </h2>
            <UserCard
              user={{
                firstName,
                lastName,
                age,
                gender,
                about,
                photoUrl: photo,
                skills,
              }}
            />
            <a
              className="block pb-5 text-center text-sm font-semibold lg:hidden"
              href="#profile-form"
            >
              Back to editing
            </a>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
