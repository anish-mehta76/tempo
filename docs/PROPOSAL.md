I'd make this a concise product overview that captures both the functionality and the creative direction. Something you can give Claude Code as the foundation for understanding what you're trying to build.
TEMPO
Product Proposal & Project Overview
Working Title: Tempo
Platform: iOS
Category: Productivity / Digital Wellbeing / Education
1. Product Overview
Tempo is a productivity application designed to make users' social media habits more intentional by turning moments of distraction into opportunities for productive activity.

The central concept is simple: users must complete a predetermined learning or productivity task before gaining access to selected distracting applications.

For example, when a user attempts to open Instagram, TikTok, or Reddit, Tempo intervenes and prompts them to complete a short MCAT Anki review. Once the required number of flashcards has been completed, the restricted applications become accessible for a predetermined period.

Rather than simply blocking distractions, Tempo redirects users toward activities that contribute to their personal and academic goals.

Core philosophy: Find your rhythm. Make your time count.
2. Core Functionality
Application Interception and Blocking
- Users select applications they want to restrict.
- Tempo uses Apple's Screen Time APIs to implement application shielding.
- When users attempt to access a restricted application, an intervention screen appears.
- The screen explains the outstanding requirement and provides a pathway into the learning activity.
- Restrictions are lifted temporarily once the requirement is completed.
- Restrictions automatically resume when the allotted access period expires.
Learning Integration
The initial focus will be integration with Anki and flashcard-based learning, particularly for students preparing for examinations such as the MCAT.

Features should include:
- Flashcard deck importing.
- Front-and-back card presentation.
- Answer revelation and response tracking.
- Customizable daily review requirements.
- Progress tracking.
- Basic spaced-repetition functionality.
The architecture should eventually support additional activities, including language learning, practice questions, reading goals, and other educational tasks.
Customization
Users should be able to configure:
- Which applications are restricted.
- The number of flashcards required per session.
- Daily study targets.
- The amount of time earned after completing a task.
- Restriction schedules.
- Different learning requirements for different times of day.
Dashboard and Progress
The main dashboard should communicate:
- Daily learning progress.
- Completed flashcards.
- Daily goals.
- Study streaks.
- Historical activity.
- Time earned through completed tasks.
The emphasis should be on positive reinforcement and consistency rather than guilt or punishment.
3. Aesthetic Direction and User Experience
The visual identity is a major priority. Tempo should feel like a premium, polished consumer application rather than a conventional productivity or educational tool.
Design Inspiration
The primary aesthetic reference is Apple Music, particularly its clean layouts, sophisticated typography, restrained color palettes, smooth transitions, and emphasis on visual simplicity.

Additional interaction inspiration comes from one sec, especially its use of subtle animations and breathing exercises to create a moment of intentionality before users continue.

The goal is to combine Apple's visual sophistication with the engaging, thoughtful interaction design of one sec.
Visual Principles
- Minimalism: Clean layouts with generous whitespace and very little visual clutter.
- Typography: Elegant, modern typography with clear hierarchy and carefully considered sizing.
- Color: A restrained palette with sophisticated gradients and subtle accent colors. Avoid excessive bright colors, gamification aesthetics, or conventional productivity-app greens.
- Depth: Subtle layering, translucency, soft gradients, and carefully controlled shadows.
- Consistency: A cohesive design language across onboarding, the dashboard, flashcards, intervention screens, and settings.
- Premium feel: Every interaction should feel deliberate, smooth, and refined.
The interface should be visually interesting without being overwhelming.
Animation and Motion Design
Animation should be an integral part of the experience rather than an afterthought.

Inspired by one sec's breathing intervention, Tempo should use subtle, fluid animations to make the transition from distraction to productivity feel natural.

Potential animation concepts include:
1. Intervention animation: When a user attempts to open a restricted application, display a calm, animated visual that encourages a brief pause. This could be a slowly expanding and contracting gradient, inspired by the rhythm of breathing.
2. Transition animations: Smooth transitions between the intervention screen, flashcard review, and unlock confirmation.
3. Progress animations: Flashcard counters, progress indicators, and completion states should animate fluidly as users make progress.
4. Unlock animation: Completing a learning requirement should produce a satisfying but understated animation that communicates the achievement and grants temporary access.
5. Ambient motion: Subtle background movement, gradients, and visual elements can give the application a sense of life without distracting from its functionality.
Animations should feel organic, purposeful, and responsive. Avoid excessive bouncing, flashy transitions, or childish gamification.
Overall Experience
Tempo should feel calm, sophisticated, and enjoyable to use.

The experience should not make users feel punished for wanting to access social media. Instead, it should introduce a small, positive interruption that encourages them to do something meaningful first.
4. Target Audience
The initial target audience is students preparing for demanding standardized examinations, particularly:
- MCAT
- LSAT
- DAT
- GRE
- USMLE
The product should initially be optimized around MCAT students and Anki integration.

Long-term, Tempo should expand to college students, language learners, working professionals, and anyone interested in developing more intentional digital habits.
5. Technical Architecture
The application should be developed natively for iOS.

Core technologies:
- Swift and SwiftUI for the frontend.
- FamilyControls for application selection and authorization.
- ManagedSettings for application shielding.
- DeviceActivity for monitoring and scheduling.
- SwiftData for local persistence.
- Supabase for future authentication and cloud synchronization.
- StoreKit or RevenueCat for subscriptions.
The initial development priority is validating the feasibility of the application interception, shielding, and unlocking mechanisms using Apple's official APIs.

The application must respect Apple's entitlement and distribution requirements. In particular, it should not promise automatic redirection between applications where iOS does not support that behavior.
6. MVP and Development Priorities
The first version should focus on making the central experience work exceptionally well.

Essential MVP features:
1. Native iOS application.
2. Onboarding and Screen Time authorization.
3. Selection of applications to restrict.
4. Actual application shielding.
5. Custom intervention screen with animation.
6. Basic flashcard review engine.
7. Daily review requirements.
8. Verification of completed learning activities.
9. Temporary application unlocking.
10. Automatic restoration of restrictions.
11. Basic progress dashboard.
Anki deck importing should be prioritized, but the first prototype can use locally created flashcards.

Features such as subscriptions, AI-generated flashcards, social functionality, and advanced analytics should be deferred until the core experience is validated.
7. Commercial Vision
Tempo will operate on a freemium subscription model.

The free version will provide basic application restrictions and learning functionality. A premium subscription could unlock advanced scheduling, unlimited applications, Anki imports, multiple learning activities, and detailed analytics.

The initial market will be MCAT and other standardized examination students, with expansion into the broader student productivity market.

Potential pricing:
- $3.99/month.
- $29.99/year.
These prices are preliminary and should be validated through beta testing.
8. Long-Term Vision
Tempo aims to make intentional technology use a natural part of everyday life.

The long-term goal is to move beyond flashcards and create an ecosystem in which users can connect their digital habits to virtually any productive activity.

Instead of simply limiting screen time, Tempo helps users make better use of it.

Tempo: Find your rhythm.
My strongest design recommendation: make Tempo feel almost like a music player rather than a productivity app. The intervention could have a beautiful, slowly pulsing visual, the flashcard interface could be exceptionally clean, and completing a review could have the same satisfying polish as finishing an album or playlist.

That visual identity could become a major part of what distinguishes Tempo from Opal and one sec.
This might also interest you.
Ad
Ad options
Learn more
i want also to conect what school you attend have like rival schools so whose the most lcoked in and also like among your friends or your area kind of like how beli has it
I actually think this could make Tempo considerably more interesting. You're introducing a social layer that turns individual productivity into a collective experience. Rather than just competing against your own screen time, you're competing with your friends, classmates, and university.

Think Opal meets Beli meets Strava, but for productivity.

I'd add this as a major component of the product proposal.
1. Tempo Social: The competitive layer
TEMPO
Social
Who's locked in?
Your university. Your friends. Your momentum.
University leaderboard
🥇
Johns Hopkins
92.4
🥈
Duke
89.1
🥉
Harvard
86.7
Illustrative weekly productivity scores
Your friends
You
#1
Sarah

2nd
Alex

3rd
Conceptual mockup of Tempo's social experience; scores and rankings are illustrative.
2. Three levels of competition
A. University rivalries
Users select their university during onboarding and join its community.

Examples:
- Johns Hopkins vs. Duke
- Harvard vs. Yale
- Columbia vs. NYU
- UCLA vs. USC
- Michigan vs. Ohio State
Each university gets a collective productivity score based on participating students.

Potential features:
- Weekly university rankings.
- Monthly inter-university competitions.
- Campus productivity statistics.
- University-specific leaderboards.
- Seasonal competitions and achievements.
The idea is to make students feel like they're contributing to something bigger than their own study streak.
B. Friends and social circles
This is where the Beli inspiration becomes particularly interesting.

Users can:
- Add friends.
- Create private groups.
- Compare weekly productivity.
- See friends' completed study goals.
- Maintain collective streaks.
- Challenge each other to study sessions.
For example, a group of pre-med friends could compete to see who completes the most MCAT reviews in a week.

I'd also introduce a feature called The Circle: a small, private leaderboard for your closest friends.
C. Local communities
Users can optionally participate in location-based leaderboards.

For example:
- Most locked-in students at Johns Hopkins.
- Most productive people in Baltimore.
- Top study groups around a university.
- Neighborhood productivity rankings.
Users should explicitly opt into location-based participation. I'd use broad geographic areas rather than publishing anyone's precise location.
3. How should productivity be measured?
This is an important design decision. You don't want the leaderboard to simply reward people for tapping through hundreds of flashcards.

I'd introduce a standardized Tempo Score.

Potential scoring components:
Activity	Contribution
Completed learning goals	High
Consistent daily activity	High
Completed study sessions	Medium
Maintaining streaks	Bonus
Completing challenges	Bonus
The score should reward consistency and verified completion, not raw screen time or unlimited flashcard volume.

University rankings should use aggregate participation-adjusted scores so that larger universities don't automatically win simply because they have more users.

I'd also prevent users from inflating their scores by repeatedly reviewing the same cards.
4. Updated product identity
I think the social layer changes how I'd describe Tempo:

Tempo is a social productivity platform that makes intentional digital habits rewarding through learning, competition, and community.

The product now has three pillars:
Focus

Earn your screen time.
Learn

Turn distractions into progress.
Compete

Get locked in together.
5. Add this to the project proposal
9. Social Ecosystem and Competitive Features
Overview
Tempo will incorporate a social and competitive ecosystem that allows users to compare productivity, participate in group challenges, and compete with friends, universities, and local communities.

Inspired by the social discovery and ranking mechanics of Beli and the activity-sharing model of Strava, Tempo will transform individual productivity into a collective experience.

The objective is to make productivity socially engaging without compromising the application's core emphasis on intentionality and personal development.
9.1 University Communities and Rivalries
During onboarding, users can optionally select and verify their university affiliation.

Each participating university will have its own community, allowing students to:
- View their university's collective productivity ranking.
- Compare their university against other institutions.
- Participate in weekly and monthly competitions.
- View university-wide productivity statistics.
- Earn achievements for contributing to collective goals.
Examples of potential rivalries include Johns Hopkins vs. Duke, Harvard vs. Yale, and UCLA vs. USC.

University rankings should be based on normalized productivity metrics rather than total user activity, preventing larger institutions from having an automatic advantage.
9.2 Friends and Private Communities
Users can add friends and create private productivity groups.

Features should include:
- Friend leaderboards.
- Weekly productivity rankings.
- Shared study challenges.
- Collective streaks.
- Completed goal notifications.
- Private group statistics.
A central social feature, tentatively called The Circle, will allow users to create small communities with friends and compare progress.

Users should be able to control which information is shared with their friends.
9.3 Local Rankings
Tempo may introduce optional geographic communities based on broad locations, such as:
- Universities and campuses.
- Cities.
- Neighborhoods.
- Regional communities.
Users can participate in local productivity rankings and compare their progress with other members of their area.

Location participation must be optional. The application should use coarse geographic categories and must never publicly expose users' precise locations or real-time whereabouts.
9.4 Tempo Score
The application will develop a standardized scoring system to measure productive activity.

Potential scoring components include:
- Completion of assigned learning activities.
- Consistency across multiple days.
- Verified study sessions.
- Completion of group challenges.
- Achievement of weekly objectives.
The scoring system should prioritize consistency and meaningful task completion rather than rewarding excessive activity or repetitive actions.

University and community leaderboards should use normalized metrics that account for differences in community size and participation.

Anti-cheating mechanisms should prevent repeated reviews, artificial activity, and manipulated completion records from inflating scores.
9.5 Challenges and Achievements
Future versions may introduce:
- Weekly study competitions.
- University-versus-university challenges.
- Friends-only competitions.
- Monthly productivity milestones.
- Personal records and achievements.
- Seasonal community competitions.
9.6 Social Design Philosophy
The social experience should feel like a premium lifestyle and community application, not a traditional gamified education platform.

Leaderboards should be visually clean, intuitive, and engaging.

The design should prioritize:
- Elegant rankings.
- Minimal profile cards.
- Subtle achievement animations.
- Clear productivity statistics.
- Smooth transitions.
- A restrained visual hierarchy.
Competition should encourage users rather than shame those who are less active.

Social features should be optional and secondary to the core learning and application-restriction functionality.
9.7 Privacy and Integrity
- University affiliation should be verified where possible.
- Users should control their profile visibility.
- Friend activity sharing should require consent.
- Geographic rankings should use broad areas.
- Precise location data should never be publicly displayed.
- Users should be able to opt out of competitive features.
- Leaderboard scores should be based on validated activity.
6. One strategic recommendation
I'd actually make the social component a major differentiator, but build it after the core blocking experience.

There is one feature I'd particularly like to explore: weekly university rankings that reset every Sunday. This gives users a recurring reason to come back, creates friendly rivalries, and makes the app feel alive.

The combination of personal progress, friend competition, and university pride could be much more compelling than another app blocker.
This platform turns product ideas into working apps.
Ad
Ad options
Learn more