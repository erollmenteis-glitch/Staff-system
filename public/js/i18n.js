// English / Khmer switch.
// Pages are written in English. When Khmer is chosen, every piece of on-screen text
// that matches an entry below is swapped for its Khmer version as it appears.
// To fix a translation, edit the Khmer text on the right. To add one, add a new line.
// People's names, notes and other typed data are only touched if they exactly match an entry.

const KM = {
  // Menu and layout
  "Dashboard": "ផ្ទាំងគ្រប់គ្រង",
  "Attendance": "វត្តមាន",
  "Leave": "ច្បាប់ឈប់សម្រាក",
  "Staff": "បុគ្គលិក",
  "Teachers": "គ្រូបង្រៀន",
  "Teacher": "គ្រូបង្រៀន",
  "Announcements": "សេចក្តីជូនដំណឹង",
  "My profile": "ប្រវត្តិរូបរបស់ខ្ញុំ",
  "Settings": "ការកំណត់",
  "Staff system": "ប្រព័ន្ធគ្រប់គ្រងបុគ្គលិក",
  "Sign out": "ចាកចេញ",
  "Admin": "អ្នកគ្រប់គ្រង",
  "admin": "អ្នកគ្រប់គ្រង",
  "HR": "ធនធានមនុស្ស",
  "hr": "ធនធានមនុស្ស",
  "Loading…": "កំពុងផ្ទុក…",
  "Loading numbers…": "កំពុងផ្ទុកលេខ…",
  "Something went wrong": "មានបញ្ហាកើតឡើង",
  "Could not load your account": "មិនអាចផ្ទុកគណនីរបស់អ្នកបានទេ",
  "My School": "សាលារបស់ខ្ញុំ",

  // Sign in
  "Sign in": "ចូល",
  "Sign in to continue.": "សូមចូលដើម្បីបន្ត។",
  "Create your account with your school email.": "បង្កើតគណនីដោយប្រើអ៊ីមែលសាលារបស់អ្នក។",
  "Continue with Google": "បន្តជាមួយ Google",
  "or": "ឬ",
  "Full name": "ឈ្មោះពេញ",
  "Email": "អ៊ីមែល",
  "Password": "ពាក្យសម្ងាត់",
  "Create account": "បង្កើតគណនី",
  "Create an account": "បង្កើតគណនី",
  "Already have an account?": "មានគណនីរួចហើយ?",
  "New here?": "ថ្មីនៅទីនេះ?",
  "Forgot password?": "ភ្លេចពាក្យសម្ងាត់?",
  "Check your email": "សូមពិនិត្យអ៊ីមែលរបស់អ្នក",
  "We sent a confirmation link to": "យើងបានផ្ញើតំណបញ្ជាក់ទៅ",
  "Click it, then come back and press the button below.": "សូមចុចវា រួចត្រឡប់មកវិញ ហើយចុចប៊ូតុងខាងក្រោម។",
  "I've confirmed": "ខ្ញុំបានបញ្ជាក់រួចហើយ",
  "Send again": "ផ្ញើម្តងទៀត",
  "Welcome": "សូមស្វាគមន៍",
  "This system has no admin yet. Set it up with": "ប្រព័ន្ធនេះមិនទាន់មានអ្នកគ្រប់គ្រងនៅឡើយទេ។ រៀបចំវាដោយប្រើ",
  "as the first admin. You can add HR staff and other admins later in Settings.": "ជាអ្នកគ្រប់គ្រងដំបូង។ អ្នកអាចបន្ថែមបុគ្គលិកធនធានមនុស្ស និងអ្នកគ្រប់គ្រងផ្សេងទៀតនៅពេលក្រោយក្នុងការកំណត់។",
  "School name": "ឈ្មោះសាលា",
  "Make me the admin": "ធ្វើឱ្យខ្ញុំជាអ្នកគ្រប់គ្រង",
  "You are now the admin.": "ឥឡូវនេះអ្នកជាអ្នកគ្រប់គ្រងហើយ។",

  // Dashboard
  "Today": "ថ្ងៃនេះ",
  "Clock in": "ចុះវត្តមានចូល",
  "Clock out": "ចុះវត្តមានចេញ",
  "You have not clocked in today.": "អ្នកមិនទាន់ចុះវត្តមានចូលថ្ងៃនេះទេ។",
  "(Not a working day.)": "(មិនមែនជាថ្ងៃធ្វើការ)",
  "Clocked in at": "បានចុះវត្តមានចូលនៅម៉ោង",
  "Have a good evening.": "សូមឱ្យមានល្ងាចដ៏ល្អ។",
  "Clocked in.": "បានចុះវត្តមានចូល។",
  "Clocked out.": "បានចុះវត្តមានចេញ។",
  "Leave balance": "ច្បាប់ឈប់សម្រាកនៅសល់",
  "Request leave": "ស្នើសុំច្បាប់",
  "+ Request leave": "+ ស្នើសុំច្បាប់",
  "Available once HR links your record.": "អាចប្រើបាននៅពេលធនធានមនុស្សភ្ជាប់កំណត់ត្រារបស់អ្នក។",
  "All announcements →": "សេចក្តីជូនដំណឹងទាំងអស់ →",
  "No announcements yet.": "មិនទាន់មានសេចក្តីជូនដំណឹងទេ។",
  "Active staff": "បុគ្គលិកកំពុងធ្វើការ",
  "Clocked in today": "បានចុះវត្តមានថ្ងៃនេះ",
  "Late today": "មកយឺតថ្ងៃនេះ",
  "On leave today": "ឈប់សម្រាកថ្ងៃនេះ",
  "Leave to approve": "ច្បាប់ត្រូវអនុម័ត",
  "Type": "ប្រភេទ",
  "Used": "បានប្រើ",
  "Left": "នៅសល់",

  // Staff
  "+ Add staff": "+ បន្ថែមបុគ្គលិក",
  "Add staff": "បន្ថែមបុគ្គលិក",
  "Import Excel": "នាំចូល Excel",
  "Export Excel": "នាំចេញ Excel",
  "Search name, ID, email, position…": "ស្វែងរកឈ្មោះ អត្តលេខ អ៊ីមែល មុខតំណែង…",
  "All types": "គ្រប់ប្រភេទ",
  "Non-teaching staff": "បុគ្គលិកមិនបង្រៀន",
  "All departments": "គ្រប់ផ្នែក",
  "Any status": "គ្រប់ស្ថានភាព",
  "Active": "កំពុងធ្វើការ",
  "active": "កំពុងធ្វើការ",
  "Inactive": "អសកម្ម",
  "inactive": "អសកម្ម",
  "Resigned": "លាឈប់",
  "resigned": "លាឈប់",
  "teacher": "គ្រូបង្រៀន",
  "staff": "បុគ្គលិក",
  "ID": "អត្តលេខ",
  "Name": "ឈ្មោះ",
  "Position": "មុខតំណែង",
  "Department": "ផ្នែក",
  "Phone": "ទូរស័ព្ទ",
  "Status": "ស្ថានភាព",
  "Edit": "កែប្រែ",
  "No staff match.": "រកមិនឃើញបុគ្គលិកទេ។",
  "Basic": "ព័ត៌មានមូលដ្ឋាន",
  "Job": "ការងារ",
  "Teaching": "ការបង្រៀន",
  "Other": "ផ្សេងៗ",
  "Staff ID": "អត្តលេខបុគ្គលិក",
  "First name": "នាមខ្លួន",
  "Last name": "នាមត្រកូល",
  "Name in Khmer / Thai": "ឈ្មោះជាភាសាខ្មែរ / ថៃ",
  "Gender": "ភេទ",
  "Female": "ស្រី",
  "Male": "ប្រុស",
  "Date of birth": "ថ្ងៃខែឆ្នាំកំណើត",
  "Nationality": "សញ្ជាតិ",
  "Email (used to sign in)": "អ៊ីមែល (ប្រើសម្រាប់ចូល)",
  "Address": "អាសយដ្ឋាន",
  "Staff type": "ប្រភេទបុគ្គលិក",
  "Employment": "ប្រភេទការងារ",
  "Full-time": "ពេញម៉ោង",
  "Part-time": "ក្រៅម៉ោង",
  "Contract": "កិច្ចសន្យា",
  "Volunteer": "ស្ម័គ្រចិត្ត",
  "Start date": "ថ្ងៃចាប់ផ្តើម",
  "End date": "ថ្ងៃបញ្ចប់",
  "Subjects taught": "មុខវិជ្ជាបង្រៀន",
  "Classes / grades": "ថ្នាក់ / កម្រិតថ្នាក់",
  "Homeroom class": "ថ្នាក់ទទួលបន្ទុក",
  "Teaching hours per week": "ម៉ោងបង្រៀនក្នុងមួយសប្តាហ៍",
  "Qualification": "កម្រិតវប្បធម៌",
  "Emergency contact": "អ្នកទំនាក់ទំនងពេលអាសន្ន",
  "Emergency phone": "ទូរស័ព្ទពេលអាសន្ន",
  "Notes": "កំណត់ចំណាំ",
  "Delete this record": "លុបកំណត់ត្រានេះ",
  "Import staff from Excel": "នាំចូលបុគ្គលិកពី Excel",
  "Import": "នាំចូល",
  "e.g. T-001": "ឧ. T-001",
  "e.g. English teacher, Accountant": "ឧ. គ្រូភាសាអង់គ្លេស គណនេយ្យករ",
  "e.g. BA English, TEFL": "ឧ. បរិញ្ញាបត្រអង់គ្លេស TEFL",
  "Math, English": "គណិតវិទ្យា, អង់គ្លេស",

  // Teachers
  "Active teachers": "គ្រូកំពុងបង្រៀន",
  "Subjects": "មុខវិជ្ជា",
  "Teaching hours / week": "ម៉ោងបង្រៀន / សប្តាហ៍",
  "All": "ទាំងអស់",
  "Classes": "ថ្នាក់",
  "Homeroom": "ថ្នាក់ទទួលបន្ទុក",
  "Hours/wk": "ម៉ោង/សប្តាហ៍",
  "No teachers yet.": "មិនទាន់មានគ្រូបង្រៀនទេ។",
  "Add teachers and change their subjects on the Staff page, or click Edit here.": "បន្ថែមគ្រូ និងប្តូរមុខវិជ្ជារបស់ពួកគេនៅទំព័របុគ្គលិក ឬចុចកែប្រែនៅទីនេះ។",

  // Attendance
  "Daily": "ប្រចាំថ្ងៃ",
  "Monthly report": "របាយការណ៍ប្រចាំខែ",
  "My attendance": "វត្តមានរបស់ខ្ញុំ",
  "Month": "ខែ",
  "Date": "កាលបរិច្ឆេទ",
  "In": "ចូល",
  "Out": "ចេញ",
  "Hours": "ម៉ោង",
  "Note": "កំណត់ចំណាំ",
  "On time": "ទាន់ពេល",
  "Present": "មានវត្តមាន",
  "Late": "មកយឺត",
  "On leave": "ឈប់សម្រាក",
  "Absent": "អវត្តមាន",
  "Not in yet": "មិនទាន់មកដល់",
  "Day off": "ថ្ងៃសម្រាក",
  "Days present": "ថ្ងៃមានវត្តមាន",
  "Leave days": "ថ្ងៃឈប់សម្រាក",
  "Nothing this month.": "គ្មានអ្វីក្នុងខែនេះទេ។",
  "(edited by HR)": "(កែដោយធនធានមនុស្ស)",
  "No active staff yet. Add them on the Staff page.": "មិនទាន់មានបុគ្គលិកទេ។ សូមបន្ថែមនៅទំព័របុគ្គលិក។",
  "No active staff.": "គ្មានបុគ្គលិកកំពុងធ្វើការទេ។",
  "Absent = a working day with no clock-in and no approved leave. Public holidays are not counted yet.": "អវត្តមាន = ថ្ងៃធ្វើការដែលមិនបានចុះវត្តមាន និងគ្មានច្បាប់ដែលបានអនុម័ត។ មិនទាន់គិតថ្ងៃបុណ្យជាតិនៅឡើយទេ។",
  "Your account is not linked to a staff record yet. Ask HR to add your email.": "គណនីរបស់អ្នកមិនទាន់ភ្ជាប់ជាមួយកំណត់ត្រាបុគ្គលិកទេ។ សូមស្នើធនធានមនុស្សឱ្យបន្ថែមអ៊ីមែលរបស់អ្នក។",
  "Remove this record": "លុបកំណត់ត្រានេះ",
  "e.g. Forgot to clock in, confirmed by principal": "ឧ. ភ្លេចចុះវត្តមាន បញ្ជាក់ដោយនាយកសាលា",
  "Clock-in time is needed.": "ត្រូវការម៉ោងចូល។",

  // Leave
  "To approve": "ត្រូវអនុម័ត",
  "All requests": "សំណើទាំងអស់",
  "My leave": "ច្បាប់របស់ខ្ញុំ",
  "My requests": "សំណើរបស់ខ្ញុំ",
  "Record leave for staff": "កត់ត្រាច្បាប់ឱ្យបុគ្គលិក",
  "Record leave for a staff member": "កត់ត្រាច្បាប់ឱ្យបុគ្គលិក",
  "Save as approved": "រក្សាទុកជាបានអនុម័ត",
  "Staff member": "បុគ្គលិក",
  "Dates": "កាលបរិច្ឆេទ",
  "Days": "ចំនួនថ្ងៃ",
  "Reason": "មូលហេតុ",
  "Leave type": "ប្រភេទច្បាប់",
  "Half day": "កន្លះថ្ងៃ",
  "From": "ចាប់ពី",
  "To": "ដល់",
  "Approve": "អនុម័ត",
  "Reject": "បដិសេធ",
  "Change": "ផ្លាស់ប្តូរ",
  "Cancel": "បោះបង់",
  "Cancel request": "បោះបង់សំណើ",
  "Cancel this leave request?": "បោះបង់សំណើសុំច្បាប់នេះ?",
  "pending": "រង់ចាំ",
  "approved": "បានអនុម័ត",
  "rejected": "បានបដិសេធ",
  "Nothing here.": "គ្មានអ្វីនៅទីនេះទេ។",
  "Send request": "ផ្ញើសំណើ",
  "Send anyway": "ផ្ញើទោះយ៉ាងណាក៏ដោយ",
  "Request sent to HR.": "សំណើត្រូវបានផ្ញើទៅធនធានមនុស្ស។",
  "Request cancelled.": "សំណើត្រូវបានបោះបង់។",
  "Leave recorded.": "បានកត់ត្រាច្បាប់។",
  "Note to staff (optional)": "កំណត់ចំណាំទៅបុគ្គលិក (មិនចាំបាច់)",
  "End date is before start date.": "ថ្ងៃបញ្ចប់នៅមុនថ្ងៃចាប់ផ្តើម។",
  "Those dates have no working days.": "កាលបរិច្ឆេទទាំងនោះគ្មានថ្ងៃធ្វើការទេ។",
  "Annual leave": "ច្បាប់ឈប់សម្រាកប្រចាំឆ្នាំ",
  "Sick leave": "ច្បាប់ឈប់សម្រាកព្យាបាលជំងឺ",
  "Personal leave": "ច្បាប់ផ្ទាល់ខ្លួន",
  "Maternity leave": "ច្បាប់លំហែមាតុភាព",
  "Unpaid leave": "ច្បាប់គ្មានប្រាក់ឈ្នួល",

  // Announcements
  "+ New announcement": "+ សេចក្តីជូនដំណឹងថ្មី",
  "New announcement": "សេចក្តីជូនដំណឹងថ្មី",
  "Title": "ចំណងជើង",
  "Message": "សារ",
  "Post": "ផ្សាយ",
  "Posted.": "បានផ្សាយ។",
  "Delete this announcement?": "លុបសេចក្តីជូនដំណឹងនេះ?",

  // Profile
  "To change any of these details, ask HR.": "ដើម្បីកែប្រែព័ត៌មានទាំងនេះ សូមស្នើធនធានមនុស្ស។",
  "There is no staff record with this email yet. Ask HR to add you on the Staff page using exactly this email address.": "មិនទាន់មានកំណត់ត្រាបុគ្គលិកជាមួយអ៊ីមែលនេះទេ។ សូមស្នើធនធានមនុស្សឱ្យបន្ថែមអ្នកនៅទំព័របុគ្គលិក ដោយប្រើអ៊ីមែលនេះពិតប្រាកដ។",
  "Signed in as": "បានចូលជា",

  // Settings
  "Who can manage the system": "អ្នកដែលអាចគ្រប់គ្រងប្រព័ន្ធ",
  "Role": "តួនាទី",
  "Add": "បន្ថែម",
  "Remove": "ដកចេញ",
  "Removed.": "បានដកចេញ។",
  "you": "អ្នក",
  "School": "សាលា",
  "Work starts": "ម៉ោងចូលធ្វើការ",
  "Work ends": "ម៉ោងចេញពីការងារ",
  "Late after (minutes past start)": "យឺតបន្ទាប់ពី (នាទីក្រោយម៉ោងចូល)",
  "Working days": "ថ្ងៃធ្វើការ",
  "Departments (comma separated)": "ផ្នែកនានា (បំបែកដោយក្បៀស)",
  "Leave types": "ប្រភេទច្បាប់",
  "Days per year for each type. Use 0 for no limit (for example unpaid leave).": "ចំនួនថ្ងៃក្នុងមួយឆ្នាំសម្រាប់ប្រភេទនីមួយៗ។ ប្រើ 0 សម្រាប់គ្មានកំណត់ (ឧ. ច្បាប់គ្មានប្រាក់ឈ្នួល)។",
  "+ Add leave type": "+ បន្ថែមប្រភេទច្បាប់",
  "Save settings": "រក្សាទុកការកំណត់",
  "Settings saved.": "បានរក្សាទុកការកំណត់។",
  "days": "ថ្ងៃ",
  "Sun": "អាទិត្យ", "Mon": "ចន្ទ", "Tue": "អង្គារ", "Wed": "ពុធ", "Thu": "ព្រហស្បតិ៍", "Fri": "សុក្រ", "Sat": "សៅរ៍",
  "Kindergarten": "មត្តេយ្យ",
  "Primary": "បឋមសិក្សា",
  "Secondary": "មធ្យមសិក្សា",
  "Administration": "រដ្ឋបាល",
  "Finance": "ហិរញ្ញវត្ថុ",
  "Support": "ផ្នែកគាំទ្រ",

  // Dialogs and messages
  "Save": "រក្សាទុក",
  "Saved.": "បានរក្សាទុក។",
  "Delete": "លុប",
  "Deleted.": "បានលុប។",
  "Please confirm": "សូមបញ្ជាក់",
  "Yes": "បាទ/ចាស",
  "Wrong email or password.": "អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។",
  "No account with that email.": "គ្មានគណនីជាមួយអ៊ីមែលនោះទេ។",
  "An account with this email already exists. Try signing in.": "មានគណនីជាមួយអ៊ីមែលនេះរួចហើយ។ សូមសាកល្បងចូល។",
  "Password must be at least 6 characters.": "ពាក្យសម្ងាត់ត្រូវមានយ៉ាងហោចណាស់ ៦ តួអក្សរ។",
  "Sign-in window was closed.": "ផ្ទាំងចូលត្រូវបានបិទ។",
  "This sign-in method is not turned on in Firebase yet.": "វិធីចូលនេះមិនទាន់បើកនៅក្នុង Firebase ទេ។",
  "You don't have permission to do that.": "អ្នកមិនមានសិទ្ធិធ្វើដូច្នោះទេ។",
  "Can't reach the server. Check your internet connection.": "មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ។ សូមពិនិត្យអ៊ីនធឺណិតរបស់អ្នក។",
  "Password reset email sent.": "បានផ្ញើអ៊ីមែលកំណត់ពាក្យសម្ងាត់ឡើងវិញ។",
  "Type your email first, then click Forgot password.": "សូមវាយអ៊ីមែលរបស់អ្នកជាមុនសិន រួចចុច ភ្លេចពាក្យសម្ងាត់។",
  "Not confirmed yet. Check your inbox and spam folder.": "មិនទាន់បញ្ជាក់ទេ។ សូមពិនិត្យប្រអប់សំបុត្រ និងថតសារឥតបានការ។",
  "Sent again.": "បានផ្ញើម្តងទៀត។",
  "No rows with a first or last name found.": "រកមិនឃើញជួរដែលមានឈ្មោះទេ។",
  "Staff: everyone else who signs in. They see only their own record, attendance and leave.": "បុគ្គលិក៖ អ្នកផ្សេងទៀតទាំងអស់ដែលចូលប្រព័ន្ធ។ ពួកគេឃើញតែកំណត់ត្រា វត្តមាន និងច្បាប់របស់ខ្លួនប៉ុណ្ណោះ។",
  "HR can manage staff, attendance, leave and announcements.": "ធនធានមនុស្សអាចគ្រប់គ្រងបុគ្គលិក វត្តមាន ច្បាប់ និងសេចក្តីជូនដំណឹង។",
  "Admin can also change these settings.": "អ្នកគ្រប់គ្រងក៏អាចកែការកំណត់ទាំងនេះបានដែរ។",
  "Use the same columns as Export Excel. Export once to get a template.": "ប្រើជួរឈរដូចគ្នានឹង នាំចេញ Excel។ នាំចេញម្តងដើម្បីទទួលបានគំរូ។",
  "Rows whose Staff ID or Email matches an existing record update it. Other rows are added.": "ជួរដែលមានអត្តលេខ ឬអ៊ីមែលដូចកំណត់ត្រាដែលមានស្រាប់ នឹងធ្វើបច្ចុប្បន្នភាពកំណត់ត្រានោះ។ ជួរផ្សេងទៀតនឹងត្រូវបន្ថែម។",
  "Not a working day.": "មិនមែនជាថ្ងៃធ្វើការ",

  // Profile, job descriptions, org chart, KPI, Telegram
  "+ Add indicator": "+ បន្ថែមសូចនាករ",
  "+ Add job description": "+ បន្ថែមការពិពណ៌នាការងារ",
  "+ New template": "+ គំរូថ្មី",
  "+ Start reviews": "+ ចាប់ផ្តើមការវាយតម្លៃ",
  "A template whose English name already exists is replaced.": "គំរូដែលមានឈ្មោះអង់គ្លេសដូចគ្នារួចហើយ នឹងត្រូវជំនួស។",
  "Add at least one indicator.": "សូមបន្ថែមសូចនាករយ៉ាងហោចណាស់មួយ។",
  "Add job description": "បន្ថែមការពិពណ៌នាការងារ",
  "Edit job description": "កែប្រែការពិពណ៌នាការងារ",
  "Edit KPI template": "កែប្រែគំរូ KPI",
  "After you submit, only HR can change your profile. Submit now?": "បន្ទាប់ពីដាក់ស្នើ មានតែធនធានមនុស្សទេដែលអាចកែប្រវត្តិរូបរបស់អ្នក។ ដាក់ស្នើឥឡូវនេះ?",
  "All periods": "គ្រប់កំឡុងពេល",
  "Allow pop-ups to print.": "សូមអនុញ្ញាតផ្ទាំងលោតឡើង ដើម្បីបោះពុម្ព។",
  "Applies to": "អនុវត្តចំពោះ",
  "Area (English)": "វិស័យ (អង់គ្លេស)",
  "Area (Khmer)": "វិស័យ (ខ្មែរ)",
  "Area": "វិស័យ",
  "Assess myself": "វាយតម្លៃខ្លួនឯង",
  "Choose at least one person.": "សូមជ្រើសរើសយ៉ាងហោចណាស់ម្នាក់។",
  "Choose who each person reports to. Changes save straight away.": "ជ្រើសរើសថាម្នាក់ៗរាយការណ៍ទៅអ្នកណា។ ការផ្លាស់ប្តូរត្រូវបានរក្សាទុកភ្លាមៗ។",
  "Comment": "មតិយោបល់",
  "Complete your profile": "បំពេញប្រវត្តិរូបរបស់អ្នក",
  "Connect Telegram": "ភ្ជាប់ Telegram",
  "Connect again": "ភ្ជាប់ម្តងទៀត",
  "Connected": "បានភ្ជាប់",
  "Create a KPI template first (Templates tab).": "សូមបង្កើតគំរូ KPI ជាមុនសិន (ផ្ទាំងគំរូ)។",
  "Delete this job description": "លុបការពិពណ៌នាការងារនេះ",
  "Delete this job description?": "លុបការពិពណ៌នាការងារនេះ?",
  "Delete this review?": "លុបការវាយតម្លៃនេះ?",
  "Delete this template": "លុបគំរូនេះ",
  "Delete this template? Reviews already started keep their own copy.": "លុបគំរូនេះ? ការវាយតម្លៃដែលបានចាប់ផ្តើមរួច រក្សាច្បាប់ចម្លងរបស់ខ្លួន។",
  "Details": "ព័ត៌មានលម្អិត",
  "Done": "រួចរាល់",
  "Employee can fill in / edit their own profile": "បុគ្គលិកអាចបំពេញ / កែប្រវត្តិរូបផ្ទាល់ខ្លួន",
  "Everyone": "គ្រប់គ្នា",
  "Exceeds expectations": "លើសពីការរំពឹងទុក",
  "Final": "ចុងក្រោយ",
  "Finalize": "បញ្ចប់",
  "Get leave updates and announcements on Telegram.": "ទទួលព័ត៌មានច្បាប់ និងសេចក្តីជូនដំណឹងតាម Telegram។",
  "Give a score for every indicator.": "សូមដាក់ពិន្ទុគ្រប់សូចនាករ។",
  "Grade 3A, Grade 4B": "ថ្នាក់ទី៣ក, ថ្នាក់ទី៤ខ",
  "Import KPI templates from Excel": "នាំចូលគំរូ KPI ពី Excel",
  "Import job descriptions from Excel": "នាំចូលការពិពណ៌នាការងារពី Excel",
  "Indicator (English)": "សូចនាករ (អង់គ្លេស)",
  "Indicator (Khmer)": "សូចនាករ (ខ្មែរ)",
  "Indicator": "សូចនាករ",
  "Indicators": "សូចនាករ",
  "Job description": "ការពិពណ៌នាការងារ",
  "Job descriptions": "ការពិពណ៌នាការងារ",
  "Job title (English)": "មុខតំណែង (អង់គ្លេស)",
  "Job title (Khmer)": "មុខតំណែង (ខ្មែរ)",
  "KPI review": "ការវាយតម្លៃ KPI",
  "KPI templates": "គំរូ KPI",
  "Manager comment": "មតិអ្នកគ្រប់គ្រង",
  "Manager review": "ការពិនិត្យដោយអ្នកគ្រប់គ្រង",
  "Meets expectations": "ស្របតាមការរំពឹងទុក",
  "Menu": "ម៉ឺនុយ",
  "My KPI": "KPI របស់ខ្ញុំ",
  "My job description": "ការពិពណ៌នាការងាររបស់ខ្ញុំ",
  "Needs improvement": "ត្រូវកែលម្អ",
  "New KPI template": "គំរូ KPI ថ្មី",
  "No KPI reviews yet.": "មិនទាន់មានការវាយតម្លៃ KPI ទេ។",
  "No job description assigned yet.": "មិនទាន់មានការពិពណ៌នាការងារទេ។",
  "No job descriptions yet.": "មិនទាន់មានការពិពណ៌នាការងារទេ។",
  "No org chart yet.": "មិនទាន់មានរចនាសម្ព័ន្ធស្ថាប័នទេ។",
  "No reviews yet.": "មិនទាន់មានការវាយតម្លៃទេ។",
  "No rows with a template name and indicator found.": "រកមិនឃើញជួរដែលមានឈ្មោះគំរូ និងសូចនាករទេ។",
  "No rows with an English job title found.": "រកមិនឃើញជួរដែលមានមុខតំណែងជាភាសាអង់គ្លេសទេ។",
  "No templates yet. Add one or import from Excel.": "មិនទាន់មានគំរូទេ។ សូមបន្ថែម ឬនាំចូលពី Excel។",
  "One row per indicator. Rows with the same English template name become one template. Headers can be in English or Khmer.": "មួយជួរសម្រាប់សូចនាករមួយ។ ជួរដែលមានឈ្មោះគំរូអង់គ្លេសដូចគ្នា នឹងក្លាយជាគំរូតែមួយ។ ក្បាលជួរឈរអាចជាភាសាអង់គ្លេស ឬខ្មែរ។",
  "Open my profile →": "បើកប្រវត្តិរូបរបស់ខ្ញុំ →",
  "Open": "បើក",
  "Org chart": "រចនាសម្ព័ន្ធស្ថាប័ន",
  "Edit reporting lines": "កែខ្សែរាយការណ៍",
  "Outstanding": "ល្អប្រសើរ",
  "Overall comment": "មតិយោបល់រួម",
  "Period": "កំឡុងពេល",
  "Please check and fill in your details. You can save and come back later. After you submit, only HR can change them.": "សូមពិនិត្យ និងបំពេញព័ត៌មានរបស់អ្នក។ អ្នកអាចរក្សាទុក ហើយត្រឡប់មកវិញនៅពេលក្រោយ។ បន្ទាប់ពីដាក់ស្នើ មានតែធនធានមនុស្សទេដែលអាចកែបាន។",
  "Please complete your profile.": "សូមបំពេញប្រវត្តិរូបរបស់អ្នក។",
  "Poor": "ខ្សោយ",
  "Print": "បោះពុម្ព",
  "Profile submitted.": "បានដាក់ស្នើប្រវត្តិរូប។",
  "Qualifications (English)": "លក្ខណៈសម្បត្តិ (អង់គ្លេស)",
  "Qualifications (English), one per line": "លក្ខណៈសម្បត្តិ (អង់គ្លេស) មួយបន្ទាត់មួយ",
  "Qualifications (Khmer)": "លក្ខណៈសម្បត្តិ (ខ្មែរ)",
  "Qualifications (Khmer), one per line": "លក្ខណៈសម្បត្តិ (ខ្មែរ) មួយបន្ទាត់មួយ",
  "Qualifications": "លក្ខណៈសម្បត្តិ",
  "Reopen": "បើកឡើងវិញ",
  "Reports to (job title)": "រាយការណ៍ទៅ (មុខតំណែង)",
  "Reports to": "រាយការណ៍ទៅ",
  "Responsibilities (English)": "ភារកិច្ច (អង់គ្លេស)",
  "Responsibilities (English), one per line": "ភារកិច្ច (អង់គ្លេស) មួយបន្ទាត់មួយ",
  "Responsibilities (Khmer)": "ភារកិច្ច (ខ្មែរ)",
  "Responsibilities (Khmer), one per line": "ភារកិច្ច (ខ្មែរ) មួយបន្ទាត់មួយ",
  "Responsibilities": "ភារកិច្ច",
  "Result": "លទ្ធផល",
  "Reviews": "ការវាយតម្លៃ",
  "Rows whose English job title matches an existing one update it. Other rows are added.": "ជួរដែលមានមុខតំណែងអង់គ្លេសដូចដែលមានស្រាប់ នឹងធ្វើបច្ចុប្បន្នភាពវា។ ជួរផ្សេងទៀតនឹងត្រូវបន្ថែម។",
  "Save draft": "រក្សាទុកសេចក្តីព្រាង",
  "Score": "ពិន្ទុ",
  "Select all": "ជ្រើសទាំងអស់",
  "Select none": "មិនជ្រើសទាំងអស់",
  "Self note": "កំណត់ចំណាំខ្លួនឯង",
  "Self score": "ពិន្ទុខ្លួនឯង",
  "Self": "ខ្លួនឯង",
  "Self-assessment": "ការវាយតម្លៃខ្លួនឯង",
  "Sent to your manager.": "បានផ្ញើទៅអ្នកគ្រប់គ្រងរបស់អ្នក។",
  "Skip self-assessment": "រំលងការវាយតម្លៃខ្លួនឯង",
  "Staff do a self-assessment first": "បុគ្គលិកវាយតម្លៃខ្លួនឯងជាមុន",
  "Start KPI reviews": "ចាប់ផ្តើមការវាយតម្លៃ KPI",
  "Start": "ចាប់ផ្តើម",
  "Submit self-assessment": "ដាក់ស្នើការវាយតម្លៃខ្លួនឯង",
  "Submit to HR": "ដាក់ស្នើទៅធនធានមនុស្ស",
  "Submit": "ដាក់ស្នើ",
  "Summary (English)": "សេចក្តីសង្ខេប (អង់គ្លេស)",
  "Summary (Khmer)": "សេចក្តីសង្ខេប (ខ្មែរ)",
  "Summary": "សេចក្តីសង្ខេប",
  "Target": "គោលដៅ",
  "Telegram bot username": "ឈ្មោះ Telegram bot",
  "Telegram notifications are not set up yet.": "ការជូនដំណឹងតាម Telegram មិនទាន់រៀបចំនៅឡើយទេ។",
  "Telegram opened. Press Start in the chat with the bot. It can take a few minutes to confirm.": "Telegram បានបើក។ សូមចុច Start ក្នុងការជជែកជាមួយ bot។ វាអាចចំណាយពេលពីរបីនាទីដើម្បីបញ្ជាក់។",
  "Template (English)": "គំរូ (អង់គ្លេស)",
  "Template (Khmer)": "គំរូ (ខ្មែរ)",
  "Template": "គំរូ",
  "Templates": "គំរូ",
  "Total weight": "ទម្ងន់សរុប",
  "Weight (%)": "ទម្ងន់ (%)",
  "Weights in a template should add up to 100. Scores use a 1–5 scale.": "ទម្ងន់ក្នុងគំរូមួយគួរមានសរុប 100។ ពិន្ទុប្រើមាត្រដ្ឋាន 1–5។",
  "Who": "អ្នកណា",
  "You will get notifications on Telegram.": "អ្នកនឹងទទួលការជូនដំណឹងតាម Telegram។",
  "e.g. 2026-2027 Term 1": "ឧ. ឆ្នាំសិក្សា 2026-2027 ឆមាសទី១",
  "e.g. MySchoolStaffBot": "ឧ. MySchoolStaffBot",
  "— Top level —": "— កម្រិតកំពូល —",
  "KPI": "KPI",
  "No staff record": "គ្មានកំណត់ត្រាបុគ្គលិក",
};

// Text that mixes fixed words with numbers or names.
const KM_PATTERNS = [
  [/^Hello, (.+)$/, "សួស្តី $1"],
  [/^Hello$/, "សួស្តី"],
  [/^Leave balance (\d{4})$/, "ច្បាប់ឈប់សម្រាកនៅសល់ ឆ្នាំ $1"],
  [/^(\d+) of (\d+) records$/, "$1 ក្នុងចំណោម $2 កំណត់ត្រា"],
  [/^(\d+) working days so far$/, "$1 ថ្ងៃធ្វើការរហូតមកដល់ពេលនេះ"],
  [/^([\d.]+) working day\(s\)$/, "$1 ថ្ងៃធ្វើការ"],
  [/^Work hours (.+)$/, "ម៉ោងធ្វើការ $1"],
  [/^Edit (.+)$/, "កែប្រែ $1"],
  [/^Imported: (\d+) added, (\d+) updated\.$/, "បាននាំចូល៖ បន្ថែម $1 កែប្រែ $2"],
  [/^(Approve|Reject|Change) leave for (.+)$/, (m, a, b) => `${{ Approve: "អនុម័ត", Reject: "បដិសេធ", Change: "ផ្លាស់ប្តូរ" }[a]}ច្បាប់សម្រាប់ ${b}`],
  [/^This is more than your remaining (.+) \(([\d.]+) days\)\. Send anyway\?$/, (m, a, n) => `លើសពី${tr(a)}ដែលនៅសល់របស់អ្នក (${n} ថ្ងៃ)។ ផ្ញើទោះយ៉ាងណាក៏ដោយ?`],
  [/^(.+) is already used by (.+)\.$/, "$1 ត្រូវបានប្រើដោយ $2 រួចហើយ។"],
  [/^(.+) is now (HR|an admin)\. They may need to sign out and in again\.$/, (m, e, r) => `${e} ឥឡូវជា${r === "HR" ? "ធនធានមនុស្ស" : "អ្នកគ្រប់គ្រង"}។ ពួកគេប្រហែលត្រូវចាកចេញ ហើយចូលម្តងទៀត។`],
  [/^Delete (.+)\? Attendance and leave history stay, but the person loses access\. Consider setting status to "resigned" instead\.$/, "លុប $1? ប្រវត្តិវត្តមាន និងច្បាប់នៅដដែល ប៉ុន្តែបុគ្គលនោះនឹងបាត់បង់សិទ្ធិចូល។ គួរពិចារណាដាក់ស្ថានភាព «លាឈប់» ជំនួសវិញ។"],
  [/^Remove (.+)'s (\w+) access\? They become regular staff\.$/, "ដកសិទ្ធិរបស់ $1? ពួកគេនឹងក្លាយជាបុគ្គលិកធម្មតា។"],
  [/^(\d+) reviews started\.$/, "បានចាប់ផ្តើមការវាយតម្លៃ $1"],
  [/^Total weight: ([\d.]+)$/, "ទម្ងន់សរុប: $1"],
  [/^(\d) · (.+)$/, (m, n, l) => `${n} · ${tr(l)}`],
  [/^(.+) left$/, (m, a) => `${tr(a)} នៅសល់`],
  [/^(.+) used$/, (m, a) => `${tr(a)} បានប្រើ`],
];

const STORAGE_KEY = "staff-lang";
export let lang = "en";
try { lang = localStorage.getItem(STORAGE_KEY) === "km" ? "km" : "en"; } catch { /* private mode */ }

export const locale = () => (lang === "km" ? "km-KH" : "en-GB");

/** Translate one string (used for text built in code, like dialog titles). */
export function tr(text) {
  if (lang !== "km" || !text) return text;
  const key = String(text).trim();
  if (KM[key]) return String(text).replace(key, KM[key]);
  for (const [re, rep] of KM_PATTERNS) {
    if (re.test(key)) return String(text).replace(key, key.replace(re, rep));
  }
  return text;
}

export function setLang(next) {
  try { localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
  location.reload();
}

/** The button that switches language. */
export function langButton(extraClass = "") {
  const label = lang === "km" ? "English" : "ខ្មែរ";
  return `<button type="button" class="btn ghost small lang-btn ${extraClass}" data-lang-toggle translate="no">${label}</button>`;
}

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT"]);

function translateNode(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const p = node.parentElement;
    if (!p || SKIP.has(p.tagName) || p.closest("[translate=no]")) return;
    const out = tr(node.nodeValue);
    if (out !== node.nodeValue) node.nodeValue = out;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE || node.closest("[translate=no]")) return;
  for (const attr of ["placeholder", "aria-label", "title"]) {
    if (node.hasAttribute?.(attr)) {
      const out = tr(node.getAttribute(attr));
      if (out !== node.getAttribute(attr)) node.setAttribute(attr, out);
    }
  }
  if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return;
  for (const child of node.childNodes) translateNode(child);
}

document.addEventListener("click", (e) => {
  if (e.target.closest("[data-lang-toggle]")) setLang(lang === "km" ? "en" : "km");
});

if (lang === "km") {
  document.documentElement.lang = "km";
  document.documentElement.classList.add("lang-km");
  const run = () => {
    translateNode(document.body);
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "characterData") translateNode(m.target);
        else m.addedNodes.forEach(translateNode);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    const title = new MutationObserver(() => {
      const [page, ...rest] = document.title.split(" · ");
      const out = tr(page);
      if (out !== page) document.title = [out, ...rest].join(" · ");
    });
    title.observe(document.querySelector("title"), { childList: true });
  };
  if (document.body) run(); else document.addEventListener("DOMContentLoaded", run);
}
