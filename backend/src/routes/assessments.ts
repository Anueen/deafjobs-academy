import { Hono } from "hono";
import { z } from "zod";
import { bodyLimit } from "hono/body-limit";

import type { Env } from "../types/env";

import { authMiddleware } from "../middleware/auth";
import { requireRole } from "../middleware/role";

import { assessmentSchema } from "../validators/assessmentSchema";
import {
  publishAssessment,
  transitionAssessment,
  PublishingError,
} from "../services/assessmentPublishingService";

import { SnapshotValidationError } from "../services/assessmentSnapshotService";

import { AudienceValidationError } from "../services/assessmentAudienceService";
import {
  getDocument,
  createDocument,
  updateDocumentsAtomic,
  deleteDocumentIfUnchanged,
  FirestoreError,
} from "../services/firestoreAdmin";

import {
  validateAssessmentReferences,
  prepareAssessmentDocument,
  AssessmentValidationError,
} from "../services/assessmentService";

const assessments = new Hono<Env>();

const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const publicationActionSchema = z
  .object({
    version: z.number().int().positive(),
  })
  .strict();

type StoredAssessment = {
  updateTime?: string;

  fields?: {
    status?: {
      stringValue?: string;
    };

    type?: {
      stringValue?: string;
    };

    createdBy?: {
      stringValue?: string;
    };

    createdAt?: {
      timestampValue?: string;
    };

    version?: {
      integerValue?: string;
    };
  };
};

// TEACHER ACCESS ONLY

assessments.use("*", authMiddleware, requireRole("teacher"));

assessments.use(
  "*",
  bodyLimit({
    maxSize: 1024 * 1024,

    onError: (c) =>
      c.json(
        {
          success: false,
          message: "Request is too large",
        },
        413,
      ),
  }),
);

// CREATE ASSESSMENT

assessments.post("/", async (c) => {
  try {
    const body = await c.req.json().catch(() => null);

    const parsed = assessmentSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          success: false,
          message: "Invalid assessment data",

          errors: parsed.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        400,
      );
    }

    const data = parsed.data;

    await validateAssessmentReferences(c.env, data);

    const assessmentId = crypto.randomUUID();

    const now = new Date();

    await createDocument(
      c.env,
      "assessments",
      {
        ...prepareAssessmentDocument(data),

        status: "draft",

        version: 1,

        createdBy: c.get("uid"),

        createdAt: now,

        updatedAt: now,
      },
      assessmentId,
    );

    return c.json(
      {
        success: true,

        message: "Assessment created successfully",

        assessmentId,

        status: "draft",
      },
      201,
    );
  } catch (error) {
    if (error instanceof AssessmentValidationError) {
      return c.json(
        {
          success: false,
          message: error.message,
        },
        400,
      );
    }

    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Referenced document was not found",
        },
        400,
      );
    }

    console.error("Assessment creation failed", error);

    return c.json(
      {
        success: false,
        message: "Unable to create assessment",
      },
      500,
    );
  }
});

// GET ASSESSMENT DETAILS

assessments.get("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));

  if (!id.success) {
    return c.json(
      {
        success: false,
        message: "Invalid assessment ID",
      },
      400,
    );
  }

  try {
    const assessment = await getDocument(c.env, "assessments", id.data);

    return c.json({
      success: true,

      assessmentId: id.data,

      assessment,
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Assessment not found",
        },
        404,
      );
    }

    return c.json(
      {
        success: false,
        message: "Unable to load assessment",
      },
      500,
    );
  }
});

// UPDATE DRAFT ASSESSMENT

assessments.put("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));

  if (!id.success) {
    return c.json(
      {
        success: false,
        message: "Invalid assessment ID",
      },
      400,
    );
  }

  try {
    const body = await c.req.json().catch(() => null);

    const request = z
      .object({
        version: z.number().int().positive(),
        assessment: assessmentSchema,
      })
      .strict()
      .safeParse(body);

    if (!request.success) {
      return c.json(
        {
          success: false,
          message: "Invalid assessment data",

          errors: request.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
        400,
      );
    }

    const existing = await getDocument<StoredAssessment>(c.env, "assessments", id.data);

    if (existing.fields?.status?.stringValue !== "draft") {
      return c.json(
        {
          success: false,
          message: "Only draft assessments can be edited",
        },
        409,
      );
    }

    const version = Number(existing.fields?.version?.integerValue ?? 1);

    if (request.data.version !== version) {
      return c.json(
        {
          success: false,
          message: "Assessment has changed. Refresh and try again.",
        },
        409,
      );
    }

    const data = request.data.assessment;

    if (existing.fields?.type?.stringValue !== data.type) {
      return c.json(
        {
          success: false,
          message: "Assessment type cannot be changed",
        },
        400,
      );
    }

    await validateAssessmentReferences(c.env, data);

    const createdAt = existing.fields?.createdAt?.timestampValue;

    const createdBy = existing.fields?.createdBy?.stringValue;

    if (!createdAt || !createdBy || !existing.updateTime) {
      throw new Error("Invalid stored assessment");
    }

    await updateDocumentsAtomic(c.env, [
      {
        collection: "assessments",

        id: id.data,

        updateTime: existing.updateTime,

        data: {
          ...prepareAssessmentDocument(data),

          status: "draft",

          version: version + 1,

          createdBy,

          createdAt: new Date(createdAt),

          updatedAt: new Date(),
        },
      },
    ]);

    return c.json({
      success: true,

      message: "Assessment updated successfully",

      version: version + 1,
    });
  } catch (error) {
    if (error instanceof AssessmentValidationError) {
      return c.json(
        {
          success: false,
          message: error.message,
        },
        400,
      );
    }

    if (error instanceof FirestoreError && [409, 412].includes(error.status)) {
      return c.json(
        {
          success: false,
          message: "Assessment changed. Refresh and try again.",
        },
        409,
      );
    }

    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Assessment or referenced document not found",
        },
        404,
      );
    }

    console.error("Assessment update failed", error);

    return c.json(
      {
        success: false,
        message: "Unable to update assessment",
      },
      500,
    );
  }
});

// DELETE DRAFT ASSESSMENT

assessments.delete("/:id", async (c) => {
  const id = idSchema.safeParse(c.req.param("id"));

  if (!id.success) {
    return c.json(
      {
        success: false,
        message: "Invalid assessment ID",
      },
      400,
    );
  }

  try {
    const existing = await getDocument<StoredAssessment>(c.env, "assessments", id.data);

    if (existing.fields?.status?.stringValue !== "draft") {
      return c.json(
        {
          success: false,
          message: "Only draft assessments can be deleted",
        },
        409,
      );
    }

    if (!existing.updateTime) {
      throw new Error("Missing assessment update time");
    }

    await deleteDocumentIfUnchanged(c.env, "assessments", id.data, existing.updateTime);

    return c.json({
      success: true,
      message: "Draft assessment deleted successfully",
    });
  } catch (error) {
    if (error instanceof FirestoreError && error.status === 404) {
      return c.json(
        {
          success: false,
          message: "Assessment not found",
        },
        404,
      );
    }

    if (error instanceof FirestoreError && [409, 412].includes(error.status)) {
      return c.json(
        {
          success: false,
          message: "Assessment changed. Refresh and try again.",
        },
        409,
      );
    }

    console.error("Assessment deletion failed", error);

    return c.json(
      {
        success: false,
        message: "Unable to delete assessment",
      },
      500,
    );
  }
});
assessments.post("/:id/publish", async (c) => {
  try {
    const assessmentId = c.req.param("id");

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(assessmentId)) {
      return c.json({
        success: false,
        message: "Invalid assessment ID.",
      }, 400);
    }

    const body = await c.req.json().catch(() => null);

    const parsed =
      publicationActionSchema.safeParse(body);

    if (!parsed.success) {
      return c.json({
        success: false,
        message: "Invalid assessment version.",
      }, 400);
    }

    const result = await publishAssessment(
      c.env,
      assessmentId,
      c.get("uid"),
      parsed.data.version,
    );

    return c.json({
      success: true,
      message: "Assessment published successfully.",
      ...result,
    });

  } catch (error) {
    if (error instanceof PublishingError) {
      return c.json({
        success: false,
        message: error.message,
      }, error.status);
    }

    if (
      error instanceof SnapshotValidationError ||
      error instanceof AudienceValidationError
    ) {
      return c.json({
        success: false,
        message: error.message,
      }, 400);
    }

    if (error instanceof FirestoreError) {
      if (error.status === 404) {
        return c.json({
          success: false,
          message: "Assessment or required data not found.",
        }, 404);
      }

      if (error.status === 409 || error.status === 412) {
        return c.json({
          success: false,
          message: "Publication conflict. Refresh and retry.",
        }, 409);
      }
    }

    console.error("Assessment publishing failed:", error);

    return c.json({
      success: false,
      message: "Unable to publish assessment.",
    }, 500);
  }
});

// ==========================================
// CLOSE & ARCHIVE ROUTES
// ==========================================

for (const action of ["close", "archive"] as const) {
  assessments.post(`/:id/${action}`, async (c) => {
    try {
      const assessmentId = c.req.param("id");

      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(assessmentId)) {
        return c.json({
          success: false,
          message: "Invalid assessment ID.",
        }, 400);
      }

      const body = await c.req.json().catch(() => null);

      const parsed =
        publicationActionSchema.safeParse(body);

      if (!parsed.success) {
        return c.json({
          success: false,
          message: "Invalid assessment version.",
        }, 400);
      }

      const nextStatus =
        action === "close" ? "closed" : "archived";

      const result = await transitionAssessment(
        c.env,
        assessmentId,
        c.get("uid"),
        parsed.data.version,
        nextStatus,
      );

      return c.json({
        success: true,
        message: `Assessment ${nextStatus} successfully.`,
        ...result,
      });

    } catch (error) {
      if (error instanceof PublishingError) {
        return c.json({
          success: false,
          message: error.message,
        }, error.status);
      }

      if (error instanceof FirestoreError) {
        if (error.status === 404) {
          return c.json({
            success: false,
            message: "Assessment not found.",
          }, 404);
        }

        if (error.status === 409 || error.status === 412) {
          return c.json({
            success: false,
            message: "Assessment changed. Refresh and retry.",
          }, 409);
        }
      }

      console.error("Assessment lifecycle error:", error);

      return c.json({
        success: false,
        message: "Unable to update assessment status.",
      }, 500);
    }
  });
}
export default assessments;
