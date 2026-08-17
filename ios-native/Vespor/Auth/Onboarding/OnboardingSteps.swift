import SwiftUI

// The nine wizard steps. Each binds into the shared OnboardingDraft; the
// coordinator persists after every advance.

// MARK: - 0. Mode

struct ModeStep: View {
  @Binding var draft: OnboardingDraft

  private let modes: [(id: String, title: String, icon: String, blurb: String)] = [
    ("student", "Student", "graduationcap", "Track classes, marks & attendance"),
    ("teacher", "Teacher", "person.crop.rectangle", "Coming later — reserved"),
    ("institution", "Institution", "building.2", "Coming later — reserved"),
  ]

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("How will you use", accent: "Vespor?")
      ForEach(modes, id: \.id) { m in
        pickRow(id: m.id, title: m.title, icon: m.icon, blurb: m.blurb)
      }
    }
    .padding(20)
  }

  private func pickRow(id: String, title: String, icon: String, blurb: String) -> some View {
    Button {
      draft.mode = id
    } label: {
      HStack(spacing: 14) {
        Image(systemName: icon)
          .font(.system(size: 22))
          .foregroundStyle(draft.mode == id ? Color.vesporPrimary : Color.vesporMutedForeground)
          .frame(width: 34)
        VStack(alignment: .leading, spacing: 2) {
          Text(title).font(.vesporHeadline).foregroundStyle(Color.vesporForeground)
          Text(blurb).font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
        }
        Spacer()
        if draft.mode == id {
          Image(systemName: "checkmark.circle.fill")
            .foregroundStyle(Color.vesporPrimary)
        }
      }
      .padding(14)
      .background(draft.mode == id ? Color.vesporSecondary.opacity(0.4) : Color.vesporCard)
      .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
      .overlay(
        RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
          .stroke(draft.mode == id ? Color.vesporPrimary : Color.vesporBorder, lineWidth: 1)
      )
    }
    .buttonStyle(.plain)
    .disabled(id != "student") // teacher/institution modes are reserved
  }
}

// MARK: - 1. Stream

struct StreamStep: View {
  @Binding var draft: OnboardingDraft

  private let streams = [
    ("ENGINEERING", "Engineering", "gear"),
    ("MEDICAL", "Medical", "stethoscope"),
    ("COMMERCE", "Commerce", "chart.line.uptrend.xyaxis"),
    ("OTHER", "Other", "ellipsis"),
  ]

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("What's your", accent: "stream?")
      Text("This tunes your AI study tools and the community library.")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
      ForEach(streams, id: \.0) { s in
        Button {
          draft.stream = s.0
        } label: {
          HStack {
            Image(systemName: s.2)
              .frame(width: 26)
              .foregroundStyle(draft.stream == s.0 ? Color.vesporPrimary : Color.vesporMutedForeground)
            Text(s.1)
              .font(.vesporHeadline)
              .foregroundStyle(Color.vesporForeground)
            Spacer()
            if draft.stream == s.0 {
              Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.vesporPrimary)
            }
          }
          .padding(14)
          .background(draft.stream == s.0 ? Color.vesporSecondary.opacity(0.4) : Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
              .stroke(draft.stream == s.0 ? Color.vesporPrimary : Color.vesporBorder, lineWidth: 1)
          )
        }
        .buttonStyle(.plain)
      }
    }
    .padding(20)
  }
}

// MARK: - 2. College

struct CollegeStep: View {
  @Binding var draft: OnboardingDraft
  @State private var results: [University] = []
  @State private var searching = false

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("Where do you", accent: "study?")
      Text("Colleges are typed, not picked — we create yours on first use.")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
      TextField("Type your college name…", text: $draft.search)
        .font(.vesporBody)
        .textFieldStyle(.plain)
        .padding(12)
        .background(Color.vesporCard)
        .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
            .stroke(Color.vesporBorder, lineWidth: 1)
        )
        .task(id: draft.search) {
          searching = true
          defer { searching = false }
          let q = draft.search.trimmingCharacters(in: .whitespaces)
          guard !q.isEmpty else { results = []; return }
          // Debounce the search slightly.
          try? await Task.sleep(for: .milliseconds(250))
          do {
            // `/api/universities` returns a BARE ARRAY, not a wrapper.
            let r: [University] = try await APIClient.shared.get(
              "api/universities", query: ["search": q]
            )
            results = r
          } catch {
            results = []
          }
        }
      if searching {
        ProgressView().tint(.vesporPrimary)
      }
      ForEach(results) { u in
        Button {
          draft.universityId = u.id
          draft.universityName = u.name
          draft.search = u.name
        } label: {
          HStack {
            Image(systemName: "building.columns")
              .foregroundStyle(Color.vesporMutedForeground)
            Text(u.name).font(.vesporBody).foregroundStyle(Color.vesporForeground)
            Spacer()
            if draft.universityId == u.id {
              Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.vesporPrimary)
            }
          }
          .padding(12)
          .background(Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
              .stroke(draft.universityId == u.id ? Color.vesporPrimary : Color.vesporBorder, lineWidth: 1)
          )
        }
        .buttonStyle(.plain)
      }
    }
    .padding(20)
  }
}

// MARK: - 3. Branch

struct BranchStep: View {
  @Binding var draft: OnboardingDraft

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("What's your", accent: "branch?")
      TextField("e.g. Computer Science, MBBS, B.Com", text: $draft.branch)
        .font(.vesporBody)
        .textFieldStyle(.plain)
        .padding(12)
        .background(Color.vesporCard)
        .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
        .overlay(
          RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
            .stroke(Color.vesporBorder, lineWidth: 1)
        )
    }
    .padding(20)
  }
}

// MARK: - 4. Year

struct YearStep: View {
  @Binding var draft: OnboardingDraft

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("Which", accent: "year?")
      LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 3), spacing: 10) {
        ForEach(1...5, id: \.self) { y in
          Button {
            draft.year = y
          } label: {
            Text("Year \(y)")
              .font(.vesporHeadline)
              .frame(maxWidth: .infinity)
              .padding(.vertical, 14)
              .background(draft.year == y ? Color.vesporPrimary : Color.vesporCard)
              .foregroundStyle(draft.year == y ? Color.vesporPrimaryForeground : Color.vesporForeground)
              .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
              .overlay(
                RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
                  .stroke(draft.year == y ? Color.vesporPrimary : Color.vesporBorder, lineWidth: 1)
              )
          }
          .buttonStyle(.plain)
        }
      }
    }
    .padding(20)
  }
}

// MARK: - 5. Grading (grade scale + attendance rule)

struct GradingStep: View {
  @Binding var draft: OnboardingDraft
  @State private var scales: [GradeScale] = []
  @State private var loaded = false

  var body: some View {
    ScrollView {
      VStack(spacing: 12) {
        stepHeader("Grading &", accent: "attendance")
        Text("Optional — you can set this up later.")
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporMutedForeground)

        Text("GRADE SCALE")
          .font(.vesporLabelMono())
          .foregroundStyle(Color.vesporMutedForeground)
          .frame(maxWidth: .infinity, alignment: .leading)
        if loaded && scales.isEmpty {
          Text("No grade scales yet — ask your college, or skip.")
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporMutedForeground)
        }
        ForEach(scales) { scale in
          Button {
            draft.gradeScaleId = scale.id
          } label: {
            HStack {
              Text(scale.name).font(.vesporBody).foregroundStyle(Color.vesporForeground)
              Spacer()
              if draft.gradeScaleId == scale.id {
                Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.vesporPrimary)
              }
            }
            .padding(12)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
                .stroke(draft.gradeScaleId == scale.id ? Color.vesporPrimary : Color.vesporBorder, lineWidth: 1)
            )
          }
          .buttonStyle(.plain)
        }

        Text("ATTENDANCE REQUIREMENT %")
          .font(.vesporLabelMono())
          .foregroundStyle(Color.vesporMutedForeground)
          .frame(maxWidth: .infinity, alignment: .leading)
          .padding(.top, 8)
        Stepper(
          value: Binding(
            get: { draft.minAttendancePct ?? 75 },
            set: { draft.minAttendancePct = $0 }
          ),
          in: 0...100,
          step: 5
        ) {
          HStack {
            Text("\(draft.minAttendancePct ?? 75)%")
              .font(.display(20, .bold))
              .foregroundStyle(Color.vesporPrimary)
            Text("minimum attendance")
              .font(.vesporBody)
              .foregroundStyle(Color.vesporForeground)
          }
        }
      }
      .padding(20)
    }
    .task {
      guard !loaded else { return }
      do {
        // `/api/grade-scales` returns a BARE ARRAY, not a wrapper.
        let r: [GradeScale] = try await APIClient.shared.get("api/grade-scales")
        scales = r
      } catch {
        scales = []
      }
      loaded = true
    }
  }
}

// MARK: - 6. Term

struct TermStep: View {
  @Binding var draft: OnboardingDraft

  private let labelTypes = ["semester", "trimester", "quarter", "term", "year"]

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("Which", accent: "term?")
      Toggle("Skip — I'll add it later", isOn: $draft.termSkipped)
        .font(.vesporBody)
        .tint(.vesporPrimary)
      if !draft.termSkipped {
        HStack(spacing: 10) {
          Picker("Type", selection: $draft.labelType) {
            ForEach(labelTypes, id: \.self) { Text($0.capitalized).tag($0) }
          }
          .pickerStyle(.menu)
          .tint(.vesporPrimary)
          Stepper(value: $draft.termNumber, in: 1...20) {
            Text("No. \(draft.termNumber)")
              .font(.vesporBody)
              .foregroundStyle(Color.vesporForeground)
          }
        }
        DatePicker("Starts", selection: Binding(
          get: { parseDate(draft.termStart) ?? Date() },
          set: { draft.termStart = localDate($0) }
        ), displayedComponents: .date)
        .font(.vesporBody)
        DatePicker("Ends", selection: Binding(
          get: { parseDate(draft.termEnd) ?? Date() },
          set: { draft.termEnd = localDate($0) }
        ), displayedComponents: .date)
        .font(.vesporBody)
      }
    }
    .padding(20)
  }

  private func parseDate(_ s: String) -> Date? {
    let f = DateFormatter()
    f.dateFormat = "yyyy-MM-dd"
    return f.date(from: s)
  }
}

// MARK: - 7. Subjects

struct SubjectsStep: View {
  @Binding var draft: OnboardingDraft
  @State private var name = ""
  @State private var code = ""
  @State private var credits = ""

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("Add your", accent: "subjects")
      Text("\(draft.subjects.count)/30 added")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
      HStack(spacing: 8) {
        TextField("Subject name", text: $name)
          .font(.vesporBody)
          .textFieldStyle(.plain)
          .padding(10)
          .background(Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
              .stroke(Color.vesporBorder, lineWidth: 1)
          )
        TextField("Code", text: $code)
          .frame(width: 70)
          .font(.vesporBody)
          .textFieldStyle(.plain)
          .padding(10)
          .background(Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
              .stroke(Color.vesporBorder, lineWidth: 1)
          )
        TextField("Credits", text: $credits)
          .keyboardType(.decimalPad)
          .frame(width: 70)
          .font(.vesporBody)
          .textFieldStyle(.plain)
          .padding(10)
          .background(Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
              .stroke(Color.vesporBorder, lineWidth: 1)
          )
        Button {
          let trimmed = name.trimmingCharacters(in: .whitespaces)
          guard !trimmed.isEmpty, draft.subjects.count < 30 else { return }
          draft.subjects.append(
            DraftSubject(name: trimmed, code: code.trimmingCharacters(in: .whitespaces), creditHours: credits)
          )
          name = ""; code = ""; credits = ""
        } label: {
          Image(systemName: "plus.circle.fill")
            .font(.system(size: 26))
            .foregroundStyle(Color.vesporPrimary)
        }
        .buttonStyle(.plain)
      }
      ScrollView {
        ForEach(Array(draft.subjects.enumerated()), id: \.offset) { i, s in
          HStack {
            Text("\(i + 1). \(s.name)")
              .font(.vesporBody)
              .foregroundStyle(Color.vesporForeground)
            if !s.code.isEmpty {
              Text(s.code).font(.vesporLabelMono()).foregroundStyle(Color.vesporMutedForeground)
            }
            Spacer()
            Button {
              draft.subjects.remove(at: i)
              // Slots referencing removed subjects shift down.
              draft.slots.removeAll { $0.subjectIndex == i }
              draft.slots = draft.slots.map { s in
                var s = s
                if s.subjectIndex > i { s.subjectIndex -= 1 }
                return s
              }
            } label: {
              Image(systemName: "xmark.circle")
                .foregroundStyle(Color.vesporMutedForeground)
            }
            .buttonStyle(.plain)
          }
          .padding(10)
          .background(Color.vesporCard)
          .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
          .overlay(
            RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
              .stroke(Color.vesporBorder, lineWidth: 1)
          )
        }
      }
    }
    .padding(20)
  }
}

// MARK: - 8. Timetable

struct TimetableStep: View {
  @Binding var draft: OnboardingDraft
  @State private var subjectIndex = 0
  @State private var day: DayOfWeek = .mon
  @State private var startTime = "09:00"
  @State private var endTime = "10:00"
  @State private var room = ""
  @State private var timeError: String?

  /// The server's TIME_RE accepts exactly HH:MM (00:00-23:59) — a typo like
  /// "9:00" fails the whole onboarding submit with a generic 400. Validate
  /// here so the student sees which field is wrong.
  private var timeIsValid: Bool {
    let re = /^([01]\d|2[0-3]):([0-5]\d)$/
    return startTime.wholeMatch(of: re) != nil && endTime.wholeMatch(of: re) != nil
  }

  var body: some View {
    VStack(spacing: 12) {
      stepHeader("Your weekly", accent: "timetable")
      Text("Skip if you'd rather build it later — classes drive attendance.")
        .font(.vesporCaption)
        .foregroundStyle(Color.vesporMutedForeground)
      if draft.subjects.isEmpty {
        Text("Add subjects in the previous step first.")
          .font(.vesporCaption)
          .foregroundStyle(Color.vesporMutedForeground)
      } else {
        HStack(spacing: 8) {
          Picker("Subject", selection: $subjectIndex) {
            ForEach(Array(draft.subjects.enumerated()), id: \.offset) { i, s in
              Text(s.name).tag(i)
            }
          }
          .pickerStyle(.menu)
          .tint(.vesporPrimary)
          Picker("Day", selection: $day) {
            ForEach(DayOfWeek.allCases, id: \.self) { d in Text(d.label).tag(d) }
          }
          .pickerStyle(.menu)
          .tint(.vesporPrimary)
        }
        HStack(spacing: 8) {
          TextField("09:00", text: $startTime)
            .font(.mono(14))
            .textFieldStyle(.plain)
            .padding(10)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
                .stroke(Color.vesporBorder, lineWidth: 1)
            )
          TextField("10:00", text: $endTime)
            .font(.mono(14))
            .textFieldStyle(.plain)
            .padding(10)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
                .stroke(Color.vesporBorder, lineWidth: 1)
            )
          TextField("Room", text: $room)
            .font(.vesporBody)
            .textFieldStyle(.plain)
            .padding(10)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
                .stroke(Color.vesporBorder, lineWidth: 1)
            )
          Button {
            guard draft.slots.count < 80 else { return }
            guard timeIsValid else {
              timeError = "Times must be HH:MM, e.g. 09:00"
              return
            }
            guard endTime > startTime else {
              timeError = "End time must be after start time"
              return
            }
            timeError = nil
            draft.slots.append(
              DraftSlot(
                subjectIndex: subjectIndex,
                day: day,
                startTime: startTime,
                endTime: endTime,
                room: room
              )
            )
            room = ""
          } label: {
            Image(systemName: "plus.circle.fill")
              .font(.system(size: 26))
              .foregroundStyle(Color.vesporPrimary)
          }
          .buttonStyle(.plain)
        }
        if let timeError {
          Text(timeError)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporDestructive)
        }
        ScrollView {
          ForEach(Array(draft.slots.enumerated()), id: \.offset) { i, s in
            let subjectName =
              s.subjectIndex < draft.subjects.count
              ? draft.subjects[s.subjectIndex].name
              : "?"
            HStack {
              Text(s.day.label)
                .font(.mono(12, .semibold))
                .foregroundStyle(Color.vesporPrimary)
                .frame(width: 36, alignment: .leading)
              Text("\(s.startTime)–\(s.endTime)")
                .font(.mono(13))
                .foregroundStyle(Color.vesporForeground)
              Text(subjectName)
                .font(.vesporBody)
                .foregroundStyle(Color.vesporForeground)
              Spacer()
              if !s.room.isEmpty {
                Text(s.room).font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
              }
              Button {
                draft.slots.remove(at: i)
              } label: {
                Image(systemName: "xmark.circle")
                  .foregroundStyle(Color.vesporMutedForeground)
              }
              .buttonStyle(.plain)
            }
            .padding(10)
            .background(Color.vesporCard)
            .clipShape(RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous))
            .overlay(
              RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
                .stroke(Color.vesporBorder, lineWidth: 1)
            )
          }
        }
      }
    }
    .padding(20)
  }
}

// MARK: - Shared step header

private struct StepHeader: View {
  let intro: String
  let accent: String

  var body: some View {
    VStack(spacing: 0) {
      HStack(spacing: 6) {
        Text(intro)
          .font(.vesporTitle)
          .foregroundStyle(Color.vesporForeground)
        SerifAccent(text: accent)
          .font(.serifAccent(24))
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(.bottom, 4)
  }
}

private func stepHeader(_ intro: String, accent: String) -> some View {
  StepHeader(intro: intro, accent: accent)
}
