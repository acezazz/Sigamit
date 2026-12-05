const symbols = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  garage: "M3 17v-6l3-6h12l3 6v6H3z M4 11h16 M6 17v3 M18 17v3 M6 14h2 M16 14h2",
  car: "M5 17H3v-5l2-5h14l2 5v5h-2 M5 17a2 2 0 1 0 4 0 M15 17a2 2 0 1 0 4 0 M9 17h6 M4 12h16",
  motorcycle: "M5 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M13 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M8 17h4l3-6h3 M10 11h4l1-3h-2 M16 8l2-2",
  truck: "M1 16V6h13v10 M14 9h4l4 4v3h-8 M4 16a2 2 0 1 0 4 0 M16 16a2 2 0 1 0 4 0 M8 16h8",
  maintenance: "M14 4a6 6 0 0 0-7 7l-4 5a3 3 0 0 0 4 4l6-7a6 6 0 0 0 7-8l-4 4-3-3z",
  expense: "M3 6h17v14H3z M3 6l14-3v3 M15 11h6v5h-6z",
  fuel: "M3 21V3h10v18 M2 21h12 M5 6h6v5H5z M16 5l4 4v9a2 2 0 0 1-4 0v-4l-3-2",
  document: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h6",
  settings: "M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3 M12 17h.01",
  plus: "M12 5v14 M5 12h14",
  edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  archive: "M21 8v13H3V8 M1 3h22v5H1z M10 12h4",
  restore: "M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5",
  trash: "M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
  paperclip: "M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48",
  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94 M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19 M1 1l22 22",
  check: "M20 6L9 17l-5-5",
  alert: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 8v4 M12 16h.01",
  chevronRight: "M9 18l6-6-6-6",
  chevronDown: "M6 9l6 6 6-6",
  close: "M18 6L6 18 M6 6l12 12",
  mail: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 1v2 M12 21v2 M4.22 4.22l1.42 1.42 M18.36 18.36l1.42 1.42 M1 12h2 M21 12h2 M4.22 19.78l1.42-1.42 M18.36 5.64l1.42-1.42",
  moon: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
  monitor: "M2 3h20v14H2z M8 21h8 M12 17v4",
};

export type WorkspaceIconName = keyof typeof symbols;

export function WorkspaceIcon({
  name,
  size = 20,
  className,
}: {
  name: WorkspaceIconName;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={symbols[name]} />
    </svg>
  );
}
