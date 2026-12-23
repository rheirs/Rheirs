# Collaborative Collections - GitHub for Pinterest Concept

## Vision
Enable multiple users to contribute to a single collection, similar to how GitHub enables multiple developers to contribute to a repository.

## Current State vs. Collaborative Model

### Current: Individual Ownership
```
Collection "Best Photography 2024"
├── Owner: @alice
├── Content: Images curated by Alice
└── Permissions: Alice has full control
```

### Proposed: Collaborative Ownership
```
Collection "Best Photography 2024"
├── Owner: @alice (maintainer)
├── Contributors: @bob, @charlie, @diana
├── Content: Images from all contributors
├── Pull Requests: @eve wants to add 3 images
└── Permissions: Role-based access
```

## Key Features (GitHub-inspired)

### 1. **Forking**
- Anyone can "fork" a collection to their profile
- Make changes in their fork
- Original collection remains unchanged
- Similar to Pinterest "Save to Board" but with full copy

### 2. **Pull Requests**
- Contributors propose additions to a collection
- Owner reviews and approves/rejects
- Discussion thread for each proposal
- Batch approval for multiple items

### 3. **Branches** (Advanced)
- Experimental variations of a collection
- "Main" branch is the published version
- Contributors work in their branches
- Merge when ready

### 4. **Contributors & Permissions**
- **Owner**: Full control, can accept PRs
- **Maintainer**: Can accept PRs, moderate
- **Contributor**: Can submit PRs
- **Viewer**: Can view and fork

### 5. **Changelog / History**
- Track who added what
- When items were added
- Ability to revert changes
- "Blame" view showing contributor per item

### 6. **Issues**
- Request specific content
- "Looking for more minimalist photography"
- Community can vote on requests
- Link submissions to issues

## Database Schema Changes

### New Tables

```sql
-- Collection collaborators
CREATE TABLE collection_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(user_id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'maintainer', 'contributor')),
  invited_by UUID REFERENCES profiles(user_id),
  invited_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  UNIQUE(section_id, user_id)
);

-- Pull requests (proposed additions)
CREATE TABLE collection_pull_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  submitter_id UUID REFERENCES profiles(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'merged', 'rejected')),
  title TEXT NOT NULL,
  description TEXT,
  proposed_blocks JSONB NOT NULL, -- Array of blocks to add
  created_at TIMESTAMPTZ DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES profiles(user_id),
  review_comment TEXT
);

-- Forks (copies of collections)
CREATE TABLE collection_forks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  forked_section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  forked_by UUID REFERENCES profiles(user_id) ON DELETE CASCADE,
  forked_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(original_section_id, forked_by)
);

-- Collection history (who added what)
CREATE TABLE collection_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(user_id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('created', 'added', 'removed', 'updated', 'forked', 'merged_pr')),
  block_id UUID, -- Reference to specific block
  metadata JSONB, -- Store additional context
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Collection issues/requests
CREATE TABLE collection_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID REFERENCES sections(id) ON DELETE CASCADE,
  author_id UUID REFERENCES profiles(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  upvotes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);
```

## UI/UX Flow

### Contributor Workflow
1. Browse collections
2. Click "Contribute" button
3. Add items to their proposal
4. Submit PR with title/description
5. Owner gets notification
6. Owner reviews and merges/rejects

### Owner Workflow
1. Create collection (now collaborative-enabled)
2. Invite contributors
3. Review incoming PRs
4. Merge approved content
5. Track contributor activity

### Fork Workflow
1. Click "Fork" on any collection
2. Copy appears in your profile
3. Customize your fork
4. Optionally submit PR back to original

## Technical Considerations

### Pros
✅ Encourages community curation
✅ Distributed moderation
✅ Credit to contributors
✅ Reduces duplicate collections
✅ Builds community engagement

### Cons
⚠️ Complexity increases significantly
⚠️ Moderation overhead for owners
⚠️ Copyright/licensing concerns
⚠️ Need robust notification system
⚠️ Storage costs (more duplicates via forks)

## Implementation Phases

### Phase 1: Basic Collaboration (MVP)
- Multiple editors on a collection
- Simple invite system
- Activity log showing who added what
- **Estimated**: 2-3 weeks

### Phase 2: Pull Requests
- PR submission flow
- Review interface
- Approve/reject with comments
- Notifications
- **Estimated**: 3-4 weeks

### Phase 3: Forking
- Fork collection to your profile
- Track fork relationships
- Compare forks
- Submit PR from fork
- **Estimated**: 2-3 weeks

### Phase 4: Advanced Features
- Branches
- Issues/requests
- Voting system
- Advanced permissions
- **Estimated**: 4-6 weeks

## Similar Platforms

### Pinterest Group Boards
- Multiple people can pin
- No approval process
- No history/attribution
- **Simpler than our proposal**

### GitHub
- Full version control
- Complex permission system
- PR review process
- **More complex than we need**

### Are.na
- Collaborative channels
- Anyone can add to public channels
- Simple, open model
- **Good middle ground**

## Recommendation

Start with **Phase 1: Basic Collaboration** as an MVP:

### Minimal Viable Collaborative Collection
1. ✅ Owner can invite contributors
2. ✅ Contributors can add blocks directly (no PR needed initially)
3. ✅ Activity log shows who added what
4. ✅ Simple permission: owner vs contributor
5. ✅ Fork = duplicate collection (no link tracking yet)

This gives you 80% of the value with 20% of the complexity.

Then, based on user feedback, decide if you need:
- PR approval workflow (if spam becomes an issue)
- Advanced permissions (if moderation needed)
- Branches (probably never needed for visual collections)

## Questions to Consider

1. **Trust Model**: Open (anyone can add) vs. Approval (PRs)?
2. **Ownership**: Can collections have multiple equal owners?
3. **Revenue**: Do contributors get revenue share if collection is monetized?
4. **Licensing**: Who owns contributed content?
5. **Attribution**: How prominent should contributor names be?

## Next Steps

Want to:
1. **Spec this feature** - Create detailed requirements
2. **Prototype UI** - Mock up the contributor flow
3. **Start MVP** - Implement Phase 1
4. **Discuss business model** - How does this affect Rheirs's positioning?

---

**Personal Take**: This could differentiate Rheirs from Pinterest by making it more community-driven, but it significantly increases complexity. I'd recommend starting with simple multi-editor collections first, then adding PR workflow only if needed.
