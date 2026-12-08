/** Mirrors src/lib/auth.ts in the web app — same RPC, same shape. */
export type InstituteRole = 'owner' | 'teacher' | 'parent';

export interface Membership {
  institute_id: string;
  institute_name: string;
  institute_code: string;
  slug: string;
  role: InstituteRole;
  status: string;
  institute_status: string;
  permissions: string[];
}

export interface Viewer {
  id: string;
  email: string | null;
  fullName: string;
  isFounder: boolean;
  memberships: Membership[];
}
