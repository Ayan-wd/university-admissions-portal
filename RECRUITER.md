# Admissions portal review

[Open the portal](https://university-admissions-web-ayan-wd.vercel.app) · [Review the deployed source](https://github.com/Ayan-wd/university-admissions-portal/commit/d046dbbb3cd588e4a9a95e53880023fe9c7093e0) (private repository access required)

Use fictional details only. Open separate browser profiles for each role so that signing in does not replace another session. Request the demo administrator credentials privately.

1. Register Agent A at `/agent/signup`. Sign in at `/agent/login` and submit a new test application. Check that it starts as Submitted. Save its detail URL.
2. Sign in as Agent B in a separate profile. Check that the record is absent from the list and its URL does not reveal applicant details.
3. Sign in at `/admin/login`. Find the test record by its submitting agent, correct a detail and change the status to Under review.
4. Refresh Agent A’s record. Confirm the correction and the new status.
5. As admin, cancel deletion first. Check that the record remains, then confirm deletion of just this test record. Refresh Agent A’s list and revisit the saved URL to verify removal.
6. Sign out of all three profiles. A protected page should ask for sign-in again.

The hosted database contains two preloaded examples, Sam Example and Noor Example. Leave these in place for the next reviewer.

The live review workflow passed in Chrome on 27 December 2026. Separate agent sessions could not open each other’s records. The owner saw the administrator’s changes after refresh, and confirmed deletion removed the test record.
