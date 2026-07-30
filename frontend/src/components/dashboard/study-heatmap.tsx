// TEMP re-export — StudyHeatmap's real home is components/study/ (Study plan,
// contracts §10.9). The pre-rebuild dashboard still imports this path until
// the Today rebuild (Plan 02) merges; the post-rebuild sweep deletes this file
// once `grep -rn "components/dashboard/study-heatmap" frontend/src` has zero
// hits outside this file.
export { StudyHeatmap } from "@/components/study/study-heatmap"
