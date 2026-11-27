/**
 * Decide whether an existing lesson code fence is a good fit for the inline
 * Python playground.
 *
 * We deliberately keep this conservative: only self-contained, pure-Python or
 * NumPy examples become interactive. Blocks that need files, OpenCV,
 * matplotlib, external course globals or unfinished `???` placeholders stay as
 * ordinary highlighted code blocks.
 */

const UNAVAILABLE_IMPORT =
  /^\s*(?:from|import)\s+(?:cv2|matplotlib|seaborn|plotly|PIL|sklearn|scipy|torch|tensorflow|keras|pandas|requests|urllib|socket|subprocess|google\.colab|IPython)\b/m;

const UNAVAILABLE_REFERENCE =
  /\b(?:DATA_TXT|CAT_IMAGE_ROWS|NMS_READY|binary_cat|cat_nms|data\.json|data\.txt)\b|\.imread\s*\(|\.read_csv\s*\(|plt\.|cv2\.|Image\.open\s*\(|\bopen\s*\(/;

const UNFINISHED = /\?\?\?|\bTODO\b|NotImplementedError|\bYOUR[_ ]CODE\b|<your[^>]*>/i;

const SHELL_OR_MAGIC = /^\s*[!%]/m;

export function isRunnablePython(code: string): boolean {
  const trimmed = code.trim();
  if (trimmed.length < 8 || trimmed.length > 15_000) return false;
  if (UNAVAILABLE_IMPORT.test(trimmed)) return false;
  if (UNAVAILABLE_REFERENCE.test(trimmed)) return false;
  if (UNFINISHED.test(trimmed)) return false;
  if (SHELL_OR_MAGIC.test(trimmed)) return false;
  return true;
}
