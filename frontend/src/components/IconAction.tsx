/*
 * A small icon button with a hover tooltip (the label appears on hover).
 * Used for row actions like Edit / Delete / Manage across the tables.
 */
import type { ReactElement } from "react";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

interface IconActionProps {
  /** Tooltip text shown on hover (e.g. "Delete"). */
  title: string;
  onClick: () => void;
  /** The MUI icon element to render. */
  children: ReactElement;
  /** Icon color (defaults to a neutral gray). */
  color?: string;
  disabled?: boolean;
}

export default function IconAction({
  title,
  onClick,
  children,
  color = "#374151",
  disabled = false,
}: IconActionProps) {
  return (
    <Tooltip title={title} arrow>
      {/* span wrapper lets the tooltip work even when the button is disabled */}
      <span>
        <IconButton
          onClick={onClick}
          size="small"
          disabled={disabled}
          sx={{ color }}
          aria-label={title}
        >
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
}
