import type { ApiResponse } from '../types/auth'
import type {
  CreateUserPayload,
  UserFilters,
  UserListItem,
  UserStatusResult,
  UsersResult,
} from '../types/user'
import { api } from './api'

interface CreateUserResponse {
  user: UserListItem
}

interface UpdateUserStatusResponse {
  user: UserStatusResult
}

export async function fetchUsers(
  filters: UserFilters,
): Promise<UsersResult> {
  const params: Record<
    string,
    string | number
  > = {
    page: filters.page,
    limit: filters.limit,
    status: filters.status,
  }

  if (filters.search?.trim()) {
    params.search = filters.search.trim()
  }

  if (filters.role) {
    params.role = filters.role
  }

  const response = await api.get<
    ApiResponse<UsersResult>
  >('/users', {
    params,
  })

  return response.data.data
}

export async function createUser(
  payload: CreateUserPayload,
): Promise<UserListItem> {
  const response = await api.post<
    ApiResponse<CreateUserResponse>
  >('/users', payload)

  return response.data.data.user
}

export async function updateUserStatus(
  userId: number,
  isActive: boolean,
): Promise<UserStatusResult> {
  const response = await api.patch<
    ApiResponse<UpdateUserStatusResponse>
  >(`/users/${userId}/status`, {
    isActive,
  })

  return response.data.data.user
}