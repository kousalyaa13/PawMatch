# PawMatch Developer Manual

## System Overview

PawMatch uses HTML, CSS, and JavaScript for the frontend. The backend uses Node.js and Express.js. The frontend communicates with the backend using the Fetch API.

Supabase stores user accounts, favorites, and adoption records. The nØkill Network API provides pet and shelter information.

The frontend also uses SweetAlert2 for notifications and Swiper.js for pet photo galleries.

## Installation

### Prerequisites

- Node.js 22 or newer
- npm
- Git
- Supabase account and database
- nØkill Network API key

### Setup Instructions

1. Clone the GitHub repository:

   ```bash
   git clone https://github.com/kousalyaa13/PawMatch.git
   ```

2. Navigate to the project directory:

   ```bash
   cd PawMatch
   ```

3. Install all dependencies:

   ```bash
   npm install
   ```

4. Create a `.env` file in the main project directory with the following variables:

   ```env
   SUPABASE_URL=your_supabase_url
   SUPABASE_KEY=your_supabase_key
   NOKILL_API_KEY=your_api_key
   NOKILL_API_BASE_URL=https://www.nokillnetwork.org/api/v1
   PORT=3000
   ```

   Replace the placeholder values with your actual credentials. Do not commit the `.env` file to GitHub.

## Database Setup

The application uses two Supabase tables:

### `favorites` 

| Column | Description | 
| --- | --- | 
| `id` | Primary key for the record | 
| `user_id` | ID of the user who saved the pet (links to the Supabase auth user) | 
| `pet_id` | Pet ID from the nØkill Network API | 
| `pet_name` | Name of the pet | 
| `breed` | Breed of the pet | 
| `species` | Dog or cat | 
| `size` | Small, medium, or large | 
| `image_url` | Link to the pet's main photo | 
| `location` | City and state of the pet | 
| `listing_url` | Link to the original listing | 
| `notes` | Optional notes | 
| `created_at` | Timestamp the record was created | 

### `applications` 

| Column | Description | 
| --- | --- | 
| `id` | Primary key for the record |
| `user_id` | ID of the user who is tracking the pet | 
| `pet_id` | Pet ID from the nØkill Network API | 
| `pet_name` | Name of the pet | 
| `image_url` | Link to the pet's main photo | 
| `listing_url` | Link to the original listing | 
| `status` | Interested, Applied, Interview Scheduled, or Adopted | 
| `notes` | The user's personal notes | 
| `application_date` | Date the user applied | 
| `interview_date` | Date of the interview | 
| `adopted_date` | Date the pet was adopted | 
| `created_at` | Timestamp the record was created | 
| `updated_at` | Timestamp of the last update |

Both tables use a `user_id` column to connect records to individual users.

Row Level Security (RLS) must be enabled so users can only access and modify their own records.

Supabase Authentication must also be configured to allow users to create accounts and log in.

## Running the Application

Start the local server using:

```bash
npm start
```

Open the following URL in your browser:

http://localhost:3000

To stop the server, press `Ctrl + C` in the terminal.

## Deployment

PawMatch is deployed using Vercel.

To deploy the application:

1. Import the GitHub repository into Vercel.
2. Select the main branch.
3. Add the Supabase and nØkill API environment variables.
4. Deploy the application.
5. Update the Supabase authentication settings with the deployed website URL.

## Testing

The application is tested manually through the browser and Insomnia.

To test the application:

1. Start the local server.
2. Search for pets using a valid ZIP code.
3. Create an account and log in.
4. Save a pet and check the Favorites page.
5. Remove a pet from Favorites.
6. Add a pet to the Adoption Tracker.
7. Update the adoption status and notes.
8. Search for nearby shelters.
9. Open a pet with multiple photos to test the image slider.
10. Test the website on different browsers and screen sizes.

API endpoints can also be tested using Insomnia. Endpoints that require authentication must include a valid access token.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Checks the server status and environment variable configuration. |
| GET | `/api/pets` | Retrieves adoptable pets from the nØkill Network API. |
| GET | `/api/pets/:id` | Retrieves information about a specific pet. |
| GET | `/api/shelters` | Retrieves nearby shelters from the nØkill Network API. |
| POST | `/api/auth/signup` | Creates a new user account. |
| POST | `/api/auth/login` | Logs a user into their account. |
| GET | `/api/favorites` | Retrieves the user's saved pets from Supabase. |
| POST | `/api/favorites` | Adds a pet to the user's favorites. |
| DELETE | `/api/favorites/:id` | Removes a pet from the user's favorites. |
| GET | `/api/applications` | Retrieves the user's tracked adoption records. |
| POST | `/api/applications` | Adds a pet to the Adoption Tracker. |
| PATCH | `/api/applications/:id` | Updates adoption status, notes, or dates. |
| DELETE | `/api/applications/:id` | Removes an adoption record. |

All favorites and application endpoints require user authentication.

## Known Issues and Limitations

- Some pet listings do not include photos or complete information.
- The image slider only appears when a pet has multiple photos.
- Pet and shelter information depends on the availability of the external API.
- Users must log in again after closing the tab.
- The Adoption Tracker does not submit official adoption applications to shelters.

## Future Development

- Add more pet search filters.
- Allow users to sort search results.
- Add email reminders for adoption appointments.
- Improve user session management.
- Add automated tests.