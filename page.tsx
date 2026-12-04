// Example Supabase server component (Next.js / SSR pattern)
// In this TanStack Start / Vite project, you can also directly import supabase from '@/lib/supabase'

export default async function Page() {
  // If running in Next.js:
  // const cookieStore = await cookies()
  // const supabase = createClient(cookieStore)
  // const { data: todos } = await supabase.from('todos').select()

  return (
    <div>
      <h2>Supabase Integration Example</h2>
      <p>
        Import <code>supabase</code> from <code>@/lib/supabase</code> to query your database.
      </p>
    </div>
  );
}
