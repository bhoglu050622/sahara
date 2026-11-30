"use client";

export function AppLogoutButton() {
  return (
    <button
      type="button"
      className="text-sm font-medium text-[#6B5C4E] hover:text-[#0D7C66]"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      Log out
    </button>
  );
}