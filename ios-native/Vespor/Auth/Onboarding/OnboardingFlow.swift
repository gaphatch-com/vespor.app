import SwiftUI
import ClerkKit

/// Nine-step onboarding wizard — mirrors the web's OnboardingWizard 1:1.
/// Collects mode → stream → college → branch → year → grading → term →
/// subjects → timetable, then POSTs /api/onboarding/complete (which creates
/// the Semester + Subjects + ClassSlots in one transaction — the server is
/// idempotent, a re-run can't duplicate).
struct OnboardingFlow: View {
  @Environment(Clerk.self) private var clerk
  @State private var draft = makeEmptyDraft()
  @State private var submitting = false
  @State private var errorMessage: String?
  /// Called after /api/onboarding/complete succeeds. The flow is presented
  /// inline (not a sheet), so `dismiss` is a no-op — the parent flips its
  /// own onboarding flag to land the user in the app.
  var onFinished: () -> Void = {}

  var body: some View {
    NavigationStack {
      VStack(spacing: 0) {
        // Step rail — jump back to any reached step; optional steps skippable.
        ScrollView(.horizontal, showsIndicators: false) {
          HStack(spacing: 8) {
            ForEach(0..<OnboardingSteps.total, id: \.self) { i in
              let meta = OnboardingSteps.steps[i]
              Button {
                withAnimation { draft.step = i }
              } label: {
                VStack(spacing: 4) {
                  Text("\(i + 1)")
                    .font(.mono(12, .medium))
                    .frame(width: 26, height: 26)
                    .background(
                      Circle().fill(
                        i == draft.step
                          ? Color.vesporPrimary
                          : i < draft.maxStepReached ? Color.vesporSecondary : Color.vesporMuted
                      )
                    )
                    .foregroundStyle(
                      i == draft.step ? Color.vesporPrimaryForeground : Color.vesporMutedForeground
                    )
                  Text(meta.label)
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(
                      i == draft.step ? Color.vesporPrimary : Color.vesporMutedForeground
                    )
                    .overlay(alignment: .topTrailing) {
                      if meta.optional {
                        Text("*")
                          .font(.mono(9))
                          .foregroundStyle(Color.vesporMutedForeground)
                          .offset(x: 6, y: -3)
                      }
                    }
                }
                .frame(width: 56)
              }
              .disabled(i > draft.maxStepReached)
              .buttonStyle(.plain)
            }
          }
          .padding(.horizontal, 12)
          .padding(.vertical, 8)
        }
        .background(Color.vesporSurface)

        Divider().overlay(Color.vesporBorder)

        // Current step.
        stepView
          .id(draft.step) // fresh state per step
          .frame(maxWidth: .infinity, maxHeight: .infinity)

        // Footer.
        VStack(spacing: 8) {
          if let errorMessage {
            Text(errorMessage)
              .font(.vesporCaption)
              .foregroundStyle(Color.vesporDestructive)
              .multilineTextAlignment(.center)
          }
          HStack(spacing: 12) {
            if draft.step > 0 {
              Button("Back") {
                withAnimation { draft.step = max(0, draft.step - 1) }
              }
              .buttonStyle(.bordered)
              .tint(.vesporSecondary)
            }
            Button {
              advance()
            } label: {
              Text(draft.step == OnboardingSteps.total - 1 ? "Finish" : "Next")
                .font(.vesporHeadline)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 8)
                .foregroundStyle(Color.vesporPrimaryForeground)
            }
            .buttonStyle(.borderedProminent)
            .tint(.vesporPrimary)
            .disabled(submitting)
          }
          .padding(.horizontal, 20)
        }
        .padding(.vertical, 12)
        .background(Color.vesporSurface)
      }
      .vesporBackground()
      .navigationTitle("Set up your workspace")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          if draft.step < OnboardingSteps.total - 1 {
            Button("Skip") {
              // Skip advances past optional steps, and lets required steps be
              // deferred too — the server fills in defaults. Jumping ahead
              // records the step as reached.
              advance()
            }
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
          }
        }
      }
      .onAppear {
        if let restored = restoreDraft(for: clerk.user?.id) {
          draft = restored
        }
      }
    }
  }

  @ViewBuilder
  private var stepView: some View {
    switch draft.step {
    case 0: ModeStep(draft: $draft)
    case 1: StreamStep(draft: $draft)
    case 2: CollegeStep(draft: $draft)
    case 3: BranchStep(draft: $draft)
    case 4: YearStep(draft: $draft)
    case 5: GradingStep(draft: $draft)
    case 6: TermStep(draft: $draft)
    case 7: SubjectsStep(draft: $draft)
    case 8: TimetableStep(draft: $draft)
    default: EmptyView()
    }
  }

  private func advance() {
    draft.maxStepReached = max(draft.maxStepReached, draft.step)
    saveDraft(draft, for: clerk.user?.id)

    if draft.step == OnboardingSteps.total - 1 {
      submit()
      return
    }
    withAnimation { draft.step += 1 }
  }

  private func submit() {
    guard !submitting else { return }
    submitting = true
    errorMessage = nil

    // Build the exact Zod-strict payload. Optional fields are omitted when
    // the student skipped the step.
    let payload = OnboardingPayload(
      mode: draft.mode,
      stream: draft.stream,
      universityId: draft.universityId?.isEmpty == false ? draft.universityId : nil,
      // A typed-but-not-picked college must still be sent — the server
      // creates the University row on first use (DEC-037).
      universityName: draft.universityName.isEmpty
        ? (draft.search.isEmpty ? nil : draft.search)
        : draft.universityName,
      branch: draft.branch.isEmpty ? nil : draft.branch,
      year: draft.year,
      batch: draft.batch.isEmpty ? nil : draft.batch,
      gradeScaleId: draft.gradeScaleId,
      minAttendancePct: draft.minAttendancePct.map(Double.init),
      term: draft.termSkipped
        ? nil
        : OnboardingTerm(
          name: draft.labelType.capitalized + " \(draft.termNumber)",
          number: draft.termNumber,
          labelType: draft.labelType,
          startDate: draft.termStart,
          endDate: draft.termEnd
        ),
      subjects: draft.subjects.compactMap { s in
        guard !s.name.isEmpty else { return nil }
        // The onboarding Zod requires an INT (0-30) for creditHours — a
        // decimal like 3.5 would fail .strict() and sink the whole wizard.
        return OnboardingSubject(
          name: s.name,
          code: s.code.isEmpty ? nil : s.code,
          creditHours: s.creditHours.isEmpty
            ? nil
            : Double(Int((Double(s.creditHours) ?? 0).rounded()))
        )
      },
      slots: draft.slots.compactMap { slot in
        guard slot.subjectIndex < draft.subjects.count,
              !draft.subjects[slot.subjectIndex].name.isEmpty else { return nil }
        return OnboardingSlot(
          subjectIndex: slot.subjectIndex,
          day: slot.day.rawValue,
          startTime: slot.startTime,
          endTime: slot.endTime,
          room: slot.room.isEmpty ? nil : slot.room
        )
      }
    )

    Task {
      do {
        struct OnboardingResponse: Decodable { let ok: Bool }
        let _: OnboardingResponse = try await APIClient.shared.post(
          "api/onboarding/complete", body: payload
        )
        clearDraft(for: clerk.user?.id)
        await MainActor.run { onFinished() }
      } catch {
        await MainActor.run {
          errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
          submitting = false
        }
      }
    }
  }
}
