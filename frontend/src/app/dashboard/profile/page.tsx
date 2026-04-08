'use client';

import { useUser, useClerk } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  User, Mail, Calendar, Shield, LogOut, Pencil,
} from 'lucide-react';
import { Button } from '../../../components/ui/button';

export default function ProfilePage() {
  const { user, isLoaded } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const router = useRouter();

  if (!isLoaded) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-muted/40" />
        ))}
      </div>
    );
  }

  const primaryEmail = user?.primaryEmailAddress?.emailAddress ?? '—';
  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long', day: 'numeric', year: 'numeric',
      })
    : '—';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold">Profile</h1>
        <p className="text-muted-foreground mt-1">Your account details</p>
      </div>

      {/* Avatar card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-2xl border border-border/60 bg-card/50 flex items-center gap-5"
      >
        {user?.imageUrl ? (
          <img src={user.imageUrl} alt="Avatar"
            className="w-16 h-16 rounded-full ring-2 ring-brand-500/30 object-cover" />
        ) : (
          <div className="w-16 h-16 rounded-full bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
            <User className="w-8 h-8 text-brand-500" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-lg font-semibold truncate">
            {user?.fullName || user?.firstName || 'User'}
          </div>
          <div className="text-sm text-muted-foreground truncate">{primaryEmail}</div>
        </div>
        <Button variant="outline" size="sm" onClick={() => openUserProfile()}
          className="shrink-0 gap-2">
          <Pencil className="w-3.5 h-3.5" />
          Edit
        </Button>
      </motion.div>

      {/* Details */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="rounded-2xl border border-border/60 bg-card/50 divide-y divide-border/40 overflow-hidden"
      >
        {[
          { icon: Mail,     label: 'Email Address', value: primaryEmail },
          { icon: Calendar, label: 'Member Since',  value: joinDate },
          { icon: Shield,   label: 'Clerk User ID', value: user?.id ?? '—' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-4 px-6 py-4">
            <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="text-sm font-medium mt-0.5 truncate font-mono">{value}</div>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Connected accounts */}
      {(user?.externalAccounts?.length ?? 0) > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="p-6 rounded-2xl border border-border/60 bg-card/50"
        >
          <h2 className="font-semibold mb-3 text-sm uppercase tracking-wide text-muted-foreground">
            Connected Accounts
          </h2>
          <div className="space-y-2">
            {user!.externalAccounts.map((acct) => (
              <div key={acct.id} className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />
                <span className="capitalize font-medium">{acct.provider}</span>
                <span className="text-muted-foreground truncate">
                  {acct.emailAddress || acct.username || ''}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Sign out */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="p-6 rounded-2xl border border-destructive/20 bg-destructive/5"
      >
        <h2 className="font-semibold mb-1">Sign Out</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Sign out of your ResumeIQ account on this device.
        </p>
        <Button variant="destructive" size="sm"
          onClick={() => signOut(() => router.push('/'))}
          className="gap-2">
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </Button>
      </motion.div>
    </div>
  );
}