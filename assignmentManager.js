// Assignment Class
class Assignment {
  constructor(assignmentName) {
    this.assignmentName = assignmentName;
    this.status = "not assigned"; // will be updated to released, working, submitted, pass, fail, final reminder
    this.__grade__ = null; // private variable for grade (private by convention)
  }

  /**
   * Set the grade for this assignment.
   * Also updates status to "pass" or "fail".
   */
  setGrade(grade) {
    this.__grade__ = grade;

    // if grade > 50, status is "pass", else "fail"
    if (grade > 50) {
      this.status = "pass";
    } else {
      this.status = "fail";
    }
  }
}

// Observer Class
class Observer {
  /**
   * Single notify method: prints messages including
   * student name, assignment name, and status/action.
   */
  notify(studentName, assignmentName, action) {
    // Switch statement to print different messages based on action: released, working, submitted, passed, failed, final reminder
    switch (action) {
      case "released":
        console.log(`Observer → ${studentName}, ${assignmentName} has been released.`);
        break;
      case "working":
        console.log(`Observer → ${studentName} is working on ${assignmentName}.`);
        break;
      case "submitted":
        console.log(`Observer → ${studentName} has submitted ${assignmentName}.`);
        break;
      case "passed":
        console.log(`Observer → ${studentName} has passed ${assignmentName}`);
        break;
      case "failed":
        console.log(`Observer → ${studentName} has failed ${assignmentName}`);
        break;
      case "final reminder":
        console.log(`Observer → ${studentName}, ${assignmentName} final reminder sent.`);
        break;
      default:
        console.log(`Observer → ${studentName}, ${assignmentName} ${action}`);
        break;
    }
  }
}

// Student Class
class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName;
    this.email = email;
    this.assignmentStatuses = []; // array of Assignment objects
    this.overallGrade = 0;
    this._gradedCount = 0; // how many assignments have been graded
    this._observer = observer;

    // Track timeouts for startWorking so reminders can cause early submission
    this._workTimeouts = {}; // { assignmentName: timeoutId }
  }

  // Setter methods for fullName and email
  setFullName(newName) {
    this.fullName = newName;
  }
  setEmail(newEmail) {
    this.email = newEmail;
  }

  // Internal helper method to find assignment by name
  _findAssignment(assignmentName) {
    return this.assignmentStatuses.find(
      (a) => a.assignmentName === assignmentName
    );
  }

  // Internal helper to notify observer
  _notify(assignmentName, action) {
    if (this._observer && typeof this._observer.notify === "function") {
      this._observer.notify(this.fullName, assignmentName, action);
    }
  }

  /**
   * updateAssignmentStatus(name, grade?)
   * - If assignment does not exist: add the assignment and with status "released".
   * - If assignment exists and grade is provided: use setGrade() and update pass/fail via observer.
   */
  updateAssignmentStatus(assignmentName, grade) {
    let assignment = this._findAssignment(assignmentName);

    // If assignment doesn't exist yet, create it and add to statuses
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
    }

    // If a grade is provided, this is grading logic
    if (grade !== undefined && grade !== null) {
      assignment.setGrade(grade);

      // Update overallGrade as average of all graded assignments
      this._gradedCount += 1;
      this.overallGrade =
        (this.overallGrade * (this._gradedCount - 1) + grade) /
        this._gradedCount;

      // Notify pass/fail
      if (assignment.status === "pass") {
        this._notify(assignmentName, "passed");
      } else if (assignment.status === "fail") {
        this._notify(assignmentName, "failed");
      }
    } else {
      // No grade provided: treat as release
      assignment.status = "released";
      this._notify(assignmentName, "released");
    }
  }

  /**
   * getAssignmentStatus(name)
   * - If assignment does not exist: return "Hasn't been assigned".
   * - If status is "pass" or "fail": return "Pass" or "Fail".
   * - Otherwise return the current status string (released, working, submitted, etc).
   */
  getAssignmentStatus(assignmentName) {
    const assignment = this._findAssignment(assignmentName);

    // Return Hasn't been assigned if assignment is not found (doesn't exist)
    if (!assignment) {
      return "Hasn't been assigned";
    }

    // Return 'Pass' or 'Fail' for those statuses
    if (assignment.status === "pass") {
      return "Pass";
    } else if (assignment.status === "fail") {
      return "Fail";
    }

    return assignment.status;
  }

  /**
   * startWorking(name)
   * - If assignment doesn’t exist yet, create it.
   * - Set status to "working".
   * - Asynchronously wait 500ms then submitAssignment,
   *   unless a reminder caused early submission.
   */
  startWorking(assignmentName) {
    let assignment = this._findAssignment(assignmentName);

    // If assignment doesn't exist yet, create it and add to statuses
    if (!assignment) {
      assignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(assignment);
    }

    assignment.status = "working";
    this._notify(assignmentName, "working");

    // clear existing timer if there is one
    if (this._workTimeouts[assignmentName]) {
      clearTimeout(this._workTimeouts[assignmentName]);
    }

    this._workTimeouts[assignmentName] = setTimeout(() => {
      this.submitAssignment(assignmentName);
    }, 500);
  }

  /**
   * submitAssignment(name)
   * - Change status to "submitted".
   * - Simulate grading asynchronously after 500ms
   *   using a random grade from 0 to 100 using math.random().
   */
  submitAssignment(assignmentName) {
    const assignment = this._findAssignment(assignmentName);

    // If assignment doesn't exist yet, create it and add to statuses and submit
    if (!assignment) {
      const newAssignment = new Assignment(assignmentName);
      this.assignmentStatuses.push(newAssignment);
      return this.submitAssignment(assignmentName);
    }

    // If there was a "working" timer, clear it so we don't double-submit
    if (this._workTimeouts[assignmentName]) {
      clearTimeout(this._workTimeouts[assignmentName]);
      delete this._workTimeouts[assignmentName];
    }

    // If already graded, do nothing
    if (assignment.status === "pass" || assignment.status === "fail") {
      return;
    }

    // Set status to submitted and notify observer that assignment is submitted
    assignment.status = "submitted";
    this._notify(assignmentName, "submitted");

    // Async grading after 500ms
    setTimeout(() => {
      const grade = Math.floor(Math.random() * 101); // 0 to 100 inclusive
      // use updateAssignmentStatus with grade as required
      this.updateAssignmentStatus(assignmentName, grade);
    }, 500);
  }

  /**
   * Method used by ClassList.sendReminder to use the Student
   * as the point where assignmentStatuses are modified.
   * - Sets status to "final reminder" (if not yet completed)
   * - Notifies observer
   * - Forces submission even if working or not started.
   */
  receiveReminder(assignmentName) {
    const assignment = this._findAssignment(assignmentName);
    if (!assignment) {
      // If student never got the assignment at all, do nothing
      return;
    }

    // If already submitted or graded, no reminder needed
    if (
      assignment.status === "submitted" ||
      assignment.status === "pass" ||
      assignment.status === "fail"
    ) {
      return;
    }

    assignment.status = "final reminder";
    this._notify(assignmentName, "final reminder");

    // This should cause the assignment to be submitted even if still working or not started
    this.submitAssignment(assignmentName);
  }

  /**
   * getGrade()
   * - Returns average grade of all assignments that have grades.
   * - Uses the precomputed overallGrade.
   * - If no graded assignments yet, returns 0.
   */
  getGrade() {
    // If no graded assignments yet, return 0
    if (this._gradedCount === 0) {
      return 0;
    }
    return this.overallGrade;
  }
}

// ClassList Class
class ClassList {
  constructor(observer) {
    this.students = [];
    this.observer = observer;
  }

  /**
   * Add a new student.
   * Prints notification directly from here.
   */
  addStudent(student) {
    this.students.push(student);
    console.log(`${student.fullName} has been added to the classlist.`);
  }

  /**
   * Remove a student by full name.
   */
  removeStudent(fullName) {
    this.students = this.students.filter((s) => s.fullName !== fullName);
  }

  /**
   * Find a student by full name.
   */
  findStudentByName(fullName) {
    return this.students.find((s) => s.fullName === fullName);
  }

  /**
   * findOutstandingAssignments(assignmentName)
   * - If assignmentName is provided: return list of students who have NOT yet
   *   submitted OR finished (graded) that specific assignment.
   * - If assignmentName is omitted/undefined/null:
   *   return list of students who have ANY assignment that is released,
   *   working, or in final reminder (i.e., released but not yet submitted).
   */
  findOutstandingAssignments(assignmentName) {
    const outstandingStudents = [];

    this.students.forEach((student) => {
      const assignments = student.assignmentStatuses;

      if (assignmentName) {
        const assignment = assignments.find(
          (a) => a.assignmentName === assignmentName
        );

        // If assignment doesn't exist yet, count as outstanding (not submitted)
        if (!assignment) {
          outstandingStudents.push(student.fullName);
          return;
        }

        if (
          assignment.status !== "submitted" &&
          assignment.status !== "pass" &&
          assignment.status !== "fail"
        ) {
          outstandingStudents.push(student.fullName);
        }
      } else {
        // No specific assignment: any assignment that is released but not yet submitted
        const hasOutstanding = assignments.some((a) =>
          ["released", "working", "final reminder"].includes(a.status)
        );
        if (hasOutstanding) {
          outstandingStudents.push(student.fullName);
        }
      }
    });

    return outstandingStudents;
  }

  /**
   * Helper method to release a single assignment to all students, asynchronously.
   * Returns a Promise so releaseAssignmentsParallel can use Promise.all().
   */
  releaseAssignment(assignmentName) {
    return new Promise((resolve) => {
      // setTimeout(0) so multiple releases can run "in parallel"
      setTimeout(() => {
        this.students.forEach((student) => {
          student.updateAssignmentStatus(assignmentName);
        });
        resolve();
      }, 0);
    });
  }

  /**
   * releaseAssignmentsParallel(assignmentNames)
   * - Releases all given assignments in parallel using Promise.all().
   */
  releaseAssignmentsParallel(assignmentNames) {
    const promises = assignmentNames.map((name) =>
      this.releaseAssignment(name)
    );
    return Promise.all(promises);
  }

  /**
   * sendReminder(assignmentName)
   * - Notifies all students who have not yet completed the assignment.
   * - Updates the assignment status to "final reminder" via Student.receiveReminder,
   *   which prints a reminder and forces submission even if still working.
   */
  sendReminder(assignmentName) {
    this.students.forEach((student) => {
      student.receiveReminder(assignmentName);
    });
  }
}

  // === Example Usage ===
const observer = new Observer();
const classList = new ClassList(observer);

const s1 = new Student("Alice Smith", "alice@example.com", observer);
const s2 = new Student("Bob Jones", "bob@example.com", observer);

classList.addStudent(s1);
classList.addStudent(s2);

//an example of calling startWorking and sending reminders
//timing could vary in other tests!
classList.releaseAssignmentsParallel(["A1", "A2"]).then(() => {
  s1.startWorking("A1");
  s2.startWorking("A2");

  setTimeout(() => classList.sendReminder("A1"), 200);
});

